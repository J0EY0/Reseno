import { ListChevronsUpDown, RotateCcw } from "lucide-react";

import { LineSpacingField } from "@/components/editor/format-slider-field";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { AppMessages } from "@/i18n";
import { getSectionLineHeight } from "@/lib/templates";
import type { ResumeTemplateSettings } from "@/types/resume";

export type SectionLineSpacingOptions = {
  settings: ResumeTemplateSettings;
  fontSize: number;
  disabled: boolean;
  onChange: (sectionId: string, value: number | null) => void;
};

export function SectionLineSpacing({
  t,
  sectionId,
  title,
  settings,
  fontSize,
  disabled,
  onChange,
}: SectionLineSpacingOptions & {
  t: AppMessages;
  sectionId: string;
  title: string;
}) {
  const height = getSectionLineHeight(settings, sectionId);
  const label = `${title}: ${t.lineSpacing}`;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          aria-label={label}
          title={t.lineSpacing}
          className={
            height !== undefined
              ? "bg-accent text-accent-foreground"
              : undefined
          }
        >
          <ListChevronsUpDown aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      {!disabled && (
        <PopoverContent
          align="end"
          aria-label={label}
          className="grid w-64 gap-3 p-3"
        >
          <LineSpacingField
            label={t.lineSpacing}
            fontSize={fontSize}
            value={height ?? settings.bodyLineHeight}
            onChange={(value) => onChange(sectionId, value)}
          />
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-self-end text-xs text-muted-foreground"
            disabled={height === undefined}
            onClick={() => onChange(sectionId, null)}
          >
            <RotateCcw aria-hidden="true" />
            {t.useResumeLineSpacing}
          </Button>
        </PopoverContent>
      )}
    </Popover>
  );
}
