import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

import { ResourceErrorBoundary } from "@/components/resource-error-boundary";
import { ResumeEditorPane } from "@/components/editor/resume-editor-pane";
import { ResumeEditHistoryProvider } from "@/components/editor/resume-edit-history-provider";
import type { DocumentCanvasHandle } from "@/components/preview/document-canvas";
import { loadDocumentCanvas } from "@/components/preview/document-canvas-loader";
import { DocumentCanvasStatusBar } from "@/components/preview/document-canvas-status-bar";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import {
  ResumeDetailAgentHost,
  ResumeDetailAgentToggle,
} from "@/components/workspace/resume-detail-agent-host";
import { ResumeDetailWorkspaceHeader } from "@/components/workspace/resume-detail-workspace-header";
import { ResumeHistoryToolbar } from "@/components/workspace/resume-history-toolbar";
import type { ResumeDetailWorkspaceModel } from "@/components/workspace/resume-detail-workspace-types";
import { WorkspaceRouteError } from "@/components/workspace/workspace-route-error";
import { WorkspacePreviewSkeleton } from "@/components/workspace-skeletons";
import type { AppMessages, Locale } from "@/i18n";
import { useLocalizedMessages } from "@/i18n/use-localized-messages";
import { ResumeWorkspaceColumns } from "@/components/workspace/resume-workspace-columns";

// Pagination and PDF-ready preview code are owned by the document surface,
// rather than the route shell that must render immediately.
const DocumentCanvas = lazy(loadDocumentCanvas);
const ResumeDetailLeaveDialog = lazy(() =>
  import("@/components/workspace/resume-detail-leave-dialog").then(
    (module) => ({
      default: module.ResumeDetailLeaveDialog,
    }),
  ),
);
const ResumeDetailTitleDialog = lazy(() =>
  import("@/components/workspace/resume-detail-title-dialog").then(
    (module) => ({
      default: module.ResumeDetailTitleDialog,
    }),
  ),
);

function ResumeDetailContent({
  locale,
  messages,
  model,
  previewRef,
}: {
  locale: Locale;
  messages: AppMessages;
  model: ResumeDetailWorkspaceModel;
  previewRef: RefObject<DocumentCanvasHandle | null>;
}) {
  const { commands, state } = model;
  const documentMessages = useLocalizedMessages(
    state.history.version?.resume.documentLocale ??
      state.resumeItem?.documentLocale ??
      null,
  );
  const showDocumentSkeleton = state.showSkeleton || !documentMessages;
  const lineSpacing = useMemo(
    () => ({
      settings: state.previewTemplate.settings,
      fontSize: state.previewTypography.fontSize,
      disabled: state.editing.disabled,
      onChange: commands.updateSectionLineHeight,
    }),
    [
      state.previewTemplate.settings,
      state.previewTypography.fontSize,
      state.editing.disabled,
      commands.updateSectionLineHeight,
    ],
  );
  return (
    <ResumeWorkspaceColumns
      locale={locale}
      agentExpanded={!state.agent.isPanelCollapsed}
      editor={
        <ResourceErrorBoundary>
          <ResumeEditHistoryProvider
            value={{
              canUndo: state.editing.canUndo,
              canRedo: state.editing.canRedo,
              undo: commands.undo,
              redo: commands.redo,
            }}
            onBreakHistoryGroup={commands.finishHistoryGroup}
          >
            <ResumeEditorPane
              t={messages}
              documentT={documentMessages}
              disabled={state.editing.disabled}
              resume={state.history.version?.resume.resume ?? state.resume}
              lineSpacing={lineSpacing}
              updateContent={commands.updateContent}
              openSectionId={state.openSectionId}
              toggleSection={commands.toggleSection}
              sectionNavigation={state.sectionNavigation ?? undefined}
              addSection={commands.addSection}
              removeSection={commands.removeSection}
              hasLoadError={state.hasVersionLoadError}
              showSkeleton={showDocumentSkeleton}
            />
          </ResumeEditHistoryProvider>
        </ResourceErrorBoundary>
      }
      preview={
        showDocumentSkeleton ? (
          <WorkspacePreviewSkeleton />
        ) : (
          <ResourceErrorBoundary>
            <Suspense fallback={<WorkspacePreviewSkeleton />}>
              <DocumentCanvas
                ref={previewRef}
                measurementKey={state.document.measurementKey}
                variant="resume"
                onActivateSection={
                  state.editing.disabled ? undefined : commands.activateSection
                }
                t={messages}
                documentT={documentMessages}
                resume={state.previewResume}
                typography={state.previewTypography}
                template={state.previewTemplate}
                diffs={state.previewDiffs}
                draftReview={
                  state.previewReview
                    ? {
                        onSelectReviewItem: state.previewReview.selectItem,
                        exitingReviewItemIds:
                          state.previewReview.exitingReviewItemIds,
                        reviewItemIdByOperationId:
                          state.previewReview.reviewItemIdByOperationId,
                        selectedReviewItemId:
                          state.previewReview.selectedItemId ?? undefined,
                      }
                    : undefined
                }
                onPaginationReadyChange={commands.onPreviewReadyChange}
                statusBar={
                  <DocumentCanvasStatusBar>
                    {state.history.version ? (
                      <ResumeHistoryToolbar
                        locale={locale}
                        historyVersion={state.history.version}
                        isRestoring={state.history.isRestoring}
                        hasRestoreError={state.history.hasRestoreError}
                        onRestore={() => void commands.restoreVersion()}
                        onReturn={commands.returnToLatest}
                      />
                    ) : null}
                  </DocumentCanvasStatusBar>
                }
                toolbarTrailing={
                  <ResumeDetailAgentToggle messages={messages} model={model} />
                }
              />
            </Suspense>
          </ResourceErrorBoundary>
        )
      }
      agent={
        <ResourceErrorBoundary>
          <ResumeDetailAgentHost messages={messages} model={model} />
        </ResourceErrorBoundary>
      }
    />
  );
}

export function ResumeDetailWorkspaceView({
  locale,
  messages,
  model,
  onLocaleChange,
  previewRef,
}: {
  locale: Locale;
  messages: AppMessages;
  model: ResumeDetailWorkspaceModel;
  onLocaleChange: (locale: Locale) => void;
  previewRef: RefObject<DocumentCanvasHandle | null>;
}) {
  const headerRef = useRef<HTMLElement | null>(null);
  const [documentStickyTop, setDocumentStickyTop] = useState(64);

  useEffect(() => {
    const headerElement = headerRef.current;
    if (!headerElement) {
      return;
    }

    const syncDocumentStickyTop = () => {
      const nextStickyTop = Math.ceil(
        headerElement.getBoundingClientRect().height,
      );
      setDocumentStickyTop((current) =>
        current === nextStickyTop ? current : nextStickyTop,
      );
    };

    syncDocumentStickyTop();
    const resizeObserver = new ResizeObserver(syncDocumentStickyTop);
    resizeObserver.observe(headerElement);
    window.addEventListener("resize", syncDocumentStickyTop);

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", syncDocumentStickyTop);
    };
  }, []);

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-50 -translate-y-20 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground shadow-md transition-transform focus-visible:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 print:hidden"
      >
        {messages.skipToContent}
      </a>
      <ResourceErrorBoundary className="fixed bottom-4 right-4 z-50 max-w-sm bg-background shadow-lg">
        <Suspense fallback={null}>
          <ResumeDetailTitleDialog messages={messages} model={model} />
          <ResumeDetailLeaveDialog messages={messages} model={model} />
        </Suspense>
      </ResourceErrorBoundary>
      <SidebarInset
        id="main-content"
        tabIndex={-1}
        className="app-shell app-shell--document"
        style={
          {
            "--document-sticky-top": `${documentStickyTop}px`,
          } as CSSProperties
        }
      >
        <ResourceErrorBoundary>
          <ResumeDetailWorkspaceHeader
            headerRef={headerRef}
            locale={locale}
            messages={messages}
            model={model}
            onLocaleChange={onLocaleChange}
          />
        </ResourceErrorBoundary>

        {model.state.hasLoadError ? (
          <WorkspaceRouteError
            messages={messages}
            onRetry={model.commands.retryLoad}
          />
        ) : (
          <ResumeDetailContent
            locale={locale}
            messages={messages}
            model={model}
            previewRef={previewRef}
          />
        )}
      </SidebarInset>
    </SidebarProvider>
  );
}
