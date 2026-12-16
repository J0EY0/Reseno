import {
  lazy,
  memo,
  startTransition,
  Suspense,
  useState,
  type ChangeEvent,
} from "react";

import { AddSectionPopover } from "@/components/editor/add-section-popover";
import { BasicInfoCard } from "@/components/editor/basic-info-card";
import { ResumeSectionCard } from "@/components/editor/resume-section-card";
import type { SectionLineSpacingOptions } from "@/components/editor/section-line-spacing";
import {
  useEditorSectionNavigation,
  type EditorSectionNavigation,
} from "@/components/editor/use-editor-section-navigation";
import { SortableEditorList } from "@/components/editor/sortable-editor-list";
import { Card, CardContent } from "@/components/ui/card";
import { WorkspacePanelSkeleton } from "@/components/workspace-skeletons";
import type { AppMessages } from "@/i18n";
import { createId } from "@/lib/resume";
import {
  applySectionMutation,
  type ResumeSectionMutation,
} from "@/lib/resume-section-mutations";
import { createResumeSection } from "@/lib/resume-sections";
import type {
  CustomField,
  ResumeBasicInfo,
  ResumeData,
  ResumeSection,
  SectionKind,
} from "@/types/resume";

const AvatarCropDialog = lazy(() =>
  import("@/components/editor/avatar-crop-dialog").then((module) => ({
    default: module.AvatarCropDialog,
  })),
);

type ResumeEditorPaneProps = {
  t: AppMessages;
  documentT: AppMessages | null;
  disabled: boolean;
  resume: ResumeData;
  lineSpacing: SectionLineSpacingOptions;
  updateContent: (
    update: (current: ResumeData) => ResumeData,
    historyGroup?: string,
  ) => void;
  sectionNavigation?: EditorSectionNavigation;
  openSectionId: string | null;
  toggleSection: (id: string) => void;
  addSection: (section: ResumeSection) => void;
  removeSection: (id: string) => void;
  hasLoadError: boolean;
  showSkeleton: boolean;
};

export const ResumeEditorPane = memo(function ResumeEditorPane({
  t,
  documentT,
  disabled,
  resume,
  lineSpacing,
  updateContent,
  openSectionId,
  sectionNavigation,
  toggleSection,
  addSection,
  removeSection,
  hasLoadError,
  showSkeleton,
}: ResumeEditorPaneProps) {
  const { panelRef, onScroll, onInteraction } = useEditorSectionNavigation(
    openSectionId,
    sectionNavigation,
  );
  const [avatarCropSource, setAvatarCropSource] = useState<string | null>(null);

  function updateBasic<K extends keyof ResumeBasicInfo>(
    field: K,
    value: ResumeBasicInfo[K],
  ) {
    updateContent(
      (current) => ({
        ...current,
        basic: { ...current.basic, [field]: value },
      }),
      field === "avatar" ? undefined : `basic.${field}`,
    );
  }

  function updateCustomField<K extends keyof Omit<CustomField, "id">>(
    id: string,
    field: K,
    value: CustomField[K],
  ) {
    updateContent(
      (current) => ({
        ...current,
        basic: {
          ...current.basic,
          customFields: current.basic.customFields.map((item) =>
            item.id === id ? { ...item, [field]: value } : item,
          ),
        },
      }),
      `basic.customFields.${id}.${field}`,
    );
  }

  function addCustomField() {
    startTransition(() => {
      updateContent((current) => ({
        ...current,
        basic: {
          ...current.basic,
          customFields: [
            ...current.basic.customFields,
            { id: createId("field"), type: "text", label: "", value: "" },
          ],
        },
      }));
    });
  }

  function removeCustomField(id: string) {
    startTransition(() => {
      updateContent((current) => ({
        ...current,
        basic: {
          ...current.basic,
          customFields: current.basic.customFields.filter(
            (field) => field.id !== id,
          ),
        },
      }));
    });
  }

  async function handleAvatarUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    try {
      const { readAvatarFileAsDataUrl } = await import("@/lib/avatar");
      setAvatarCropSource(await readAvatarFileAsDataUrl(file));
    } finally {
      event.target.value = "";
    }
  }

  function mutateResumeSection(mutation: ResumeSectionMutation) {
    updateContent(
      (current) => {
        const result = applySectionMutation(current.sections, mutation);

        // A rejected mutation is atomic: stale UI state must never partially
        // modify the resume that the persistence layer will later snapshot.
        if (result.status !== "applied") {
          return current;
        }

        return { ...current, sections: result.sections };
      },
      mutation.type === "item.update"
        ? `section.${mutation.sectionId}.item.${mutation.itemId}.${Object.keys(mutation.patch).sort().join(".")}`
        : mutation.type === "section.rename"
          ? `section.${mutation.sectionId}.title`
          : undefined,
    );
  }

  function moveSection(sectionId: string, direction: "up" | "down") {
    startTransition(() => {
      updateContent((current) => {
        const currentIndex = current.sections.findIndex(
          (section) => section.id === sectionId,
        );

        if (currentIndex < 0) {
          return current;
        }

        const targetIndex =
          direction === "up" ? currentIndex - 1 : currentIndex + 1;

        if (targetIndex < 0 || targetIndex >= current.sections.length) {
          return current;
        }

        const nextSections = [...current.sections];
        const [targetSection] = nextSections.splice(currentIndex, 1);
        nextSections.splice(targetIndex, 0, targetSection);

        return { ...current, sections: nextSections };
      });
    });
  }

  function addResumeSection(kind: SectionKind) {
    if (!documentT) {
      return;
    }

    const nextSection = {
      ...createResumeSection(kind),
      title: documentT.sectionTitles[kind],
    };

    startTransition(() => {
      addSection(nextSection);
    });
  }

  return (
    <>
      <Suspense fallback={null}>
        <AvatarCropDialog
          t={t}
          open={Boolean(avatarCropSource)}
          source={avatarCropSource}
          onCancel={() => setAvatarCropSource(null)}
          onConfirm={(value) => {
            updateBasic("avatar", value);
            setAvatarCropSource(null);
          }}
        />
      </Suspense>

      <section
        ref={panelRef}
        onScroll={onScroll}
        onPointerDownCapture={onInteraction}
        onKeyDownCapture={onInteraction}
        onWheelCapture={onInteraction}
        aria-busy={disabled || undefined}
        className="resume-editor-panel flex flex-col print:hidden"
        inert={disabled || undefined}
      >
        <h2 className="mb-2 pt-4 text-xs font-medium text-muted-foreground">
          {t.resumeContent}
        </h2>
        {hasLoadError ? (
          <Card className="border-border/80">
            <CardContent className="p-5 text-sm text-muted-foreground">
              {t.loadError}
            </CardContent>
          </Card>
        ) : null}

        {showSkeleton ? (
          <WorkspacePanelSkeleton />
        ) : (
          <>
            <BasicInfoCard
              t={t}
              lineSpacing={lineSpacing}
              basic={resume.basic}
              collapsed={openSectionId !== "basic"}
              onToggle={() => toggleSection("basic")}
              onUpdateBasic={updateBasic}
              onUpdateCustomField={updateCustomField}
              onAddCustomField={addCustomField}
              onRemoveCustomField={removeCustomField}
              onAvatarUpload={handleAvatarUpload}
              onRemoveAvatar={() => updateBasic("avatar", "")}
            />

            <SortableEditorList
              items={resume.sections.map((section) => section.id)}
              onReorder={(sectionId, overId) =>
                mutateResumeSection({
                  type: "section.reorder",
                  sectionId,
                  overId,
                })
              }
            >
              {resume.sections.map((section) => (
                <ResumeSectionCard
                  key={section.id}
                  t={t}
                  lineSpacing={lineSpacing}
                  documentT={documentT}
                  section={section}
                  navigation={
                    sectionNavigation?.sectionId === section.id
                      ? sectionNavigation
                      : undefined
                  }
                  canMoveUp={resume.sections[0]?.id !== section.id}
                  canMoveDown={
                    resume.sections[resume.sections.length - 1]?.id !==
                    section.id
                  }
                  collapsed={openSectionId !== section.id}
                  onToggle={() => toggleSection(section.id)}
                  onMutation={mutateResumeSection}
                  onRemoveSection={removeSection}
                  onMoveSectionUp={(sectionId) => moveSection(sectionId, "up")}
                  onMoveSectionDown={(sectionId) =>
                    moveSection(sectionId, "down")
                  }
                />
              ))}
            </SortableEditorList>

            <AddSectionPopover t={t} onSelect={addResumeSection} />
          </>
        )}
      </section>
    </>
  );
});
