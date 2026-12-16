import { UserRound } from "lucide-react";
import { lazy, startTransition, Suspense } from "react";

import type { BasicInfoFieldsProps } from "./basic-info-fields";
import { EditorCardShell } from "./editor-card-shell";
import type { SectionLineSpacingOptions } from "./section-line-spacing";

const BasicInfoFields = lazy(() =>
  import("./basic-info-fields").then((module) => ({
    default: module.BasicInfoFields,
  })),
);

export function BasicInfoCard({
  collapsed,
  onToggle,
  lineSpacing,
  ...props
}: BasicInfoFieldsProps & {
  collapsed: boolean;
  onToggle: () => void;
  lineSpacing?: SectionLineSpacingOptions;
}) {
  return (
    <Suspense fallback={null}>
      <EditorCardShell
        sectionId="basic"
        icon={UserRound}
        title={props.t.basicInfo}
        toggleLabel={`${props.t.basicInfo}: ${props.t.toggleSection}`}
        collapsed={collapsed}
        onToggle={() => startTransition(onToggle)}
        lineSpacing={
          lineSpacing && { ...lineSpacing, t: props.t, sectionId: "basic" }
        }
      >
        <BasicInfoFields {...props} />
      </EditorCardShell>
    </Suspense>
  );
}
