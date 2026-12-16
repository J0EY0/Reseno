import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useRef } from "react";

import { FormatSliderField, LineSpacingField } from "./format-slider-field";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { AppMessages } from "@/i18n";
import {
  getResumeFontSizeInPoints,
  resumeFontSizeOptions,
} from "@/lib/templates";
import { cn } from "@/lib/utils";
import type {
  ResumeFontFamily,
  ResumeTemplateDefinition,
  ResumeTemplateId,
  ResumeTemplateSettings,
  ResumeTypographySettings,
} from "@/types/resume";

const fontLabels: Record<
  ResumeFontFamily,
  "fontInter" | "fontNotoSans" | "fontSerif" | "fontTimes" | "fontPlex"
> = {
  inter: "fontInter",
  noto_sans_sc: "fontNotoSans",
  serif: "fontSerif",
  times: "fontTimes",
  plex: "fontPlex",
};

export function ResumeFormatPopover({
  compact = false,
  disabled = false,
  t,
  template,
  templates,
  typography,
  settings,
  hasTemplateStyleOverrides,
  onRestoreTemplateDefaults,
  onTemplateChange,
  onTypographyChange,
  onTemplateSettingsChange,
}: {
  compact?: boolean;
  disabled?: boolean;
  t: AppMessages;
  template: ResumeTemplateId;
  templates: ResumeTemplateDefinition[];
  typography: ResumeTypographySettings;
  settings: ResumeTemplateSettings;
  hasTemplateStyleOverrides: boolean;
  onRestoreTemplateDefaults: () => void;
  onTemplateChange: (templateId: string) => void;
  onTypographyChange: (typography: ResumeTypographySettings) => void;
  onTemplateSettingsChange: (patch: Partial<ResumeTemplateSettings>) => void;
}) {
  const templateSelectTriggerRef = useRef<HTMLButtonElement>(null);

  return (
    <Popover>
      <PopoverTrigger
        type="button"
        disabled={disabled}
        className={cn(
          buttonVariants({
            variant: "outline",
            size: compact ? "icon" : "default",
          }),
        )}
        aria-label={compact ? t.format : undefined}
        title={compact ? t.format : undefined}
      >
        <SlidersHorizontal className="size-4" />
        {compact ? null : t.format}
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[340px] p-3"
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          templateSelectTriggerRef.current?.focus();
        }}
      >
        <div className="grid gap-2.5">
          <div className="flex min-h-8 items-center justify-between gap-3">
            <span className="text-sm font-medium text-foreground">
              {t.template}
            </span>
            <div className="flex min-w-0 items-center gap-1">
              <Select value={template} onValueChange={onTemplateChange}>
                <SelectTrigger
                  ref={templateSelectTriggerRef}
                  aria-label={t.applyTemplate}
                  className="w-32 justify-end rounded-md border-0 bg-transparent px-1.5 text-sm font-medium text-foreground shadow-none hover:bg-muted/60 focus-visible:border-transparent"
                  size="sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" position="popper">
                  <SelectGroup>
                    {templates.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              <TooltipProvider delayDuration={180}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span
                      className="inline-flex"
                      tabIndex={hasTemplateStyleOverrides ? undefined : 0}
                      aria-label={
                        hasTemplateStyleOverrides
                          ? undefined
                          : t.templateDefaultsActive
                      }
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t.restoreTemplateDefaults}
                        disabled={!hasTemplateStyleOverrides}
                        onClick={onRestoreTemplateDefaults}
                      >
                        <RotateCcw data-icon="inline-start" />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    {hasTemplateStyleOverrides
                      ? t.restoreTemplateDefaults
                      : t.templateDefaultsActive}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          <Separator />

          <div className="grid gap-1">
            <div className="flex min-h-8 items-center justify-between gap-3">
              <span className="text-sm font-medium text-foreground">
                {t.fontFamily}
              </span>
              <Select
                value={typography.fontFamily}
                onValueChange={(value) =>
                  onTypographyChange({
                    ...typography,
                    fontFamily: value as ResumeFontFamily,
                  })
                }
              >
                <SelectTrigger
                  aria-label={t.fontFamily}
                  className="w-44 justify-end rounded-md border-0 bg-transparent px-1.5 text-sm font-medium text-foreground shadow-none hover:bg-muted/60 focus-visible:border-transparent"
                  size="sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" position="popper">
                  <SelectGroup>
                    {Object.entries(fontLabels).map(([value, labelKey]) => (
                      <SelectItem key={value} value={value}>
                        {t[labelKey]}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>

            <div className="flex min-h-8 items-center justify-between gap-3">
              <span className="text-sm font-medium text-foreground">
                {t.fontSize}
              </span>
              <Select
                value={String(typography.fontSize)}
                onValueChange={(value) =>
                  onTypographyChange({
                    ...typography,
                    fontSize: Number(value),
                  })
                }
              >
                <SelectTrigger
                  aria-label={t.fontSize}
                  className="w-24 justify-end rounded-md border-0 bg-transparent px-1.5 text-sm font-medium text-foreground shadow-none hover:bg-muted/60 focus-visible:border-transparent"
                  size="sm"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end" position="popper">
                  {resumeFontSizeOptions.map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {getResumeFontSizeInPoints(size)} pt
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Separator />

          <FormatSliderField
            label={t.pageMargin}
            value={settings.pagePaddingX}
            min={8}
            max={18}
            step={1}
            suffix="mm"
            onChange={(value) =>
              onTemplateSettingsChange({
                pagePaddingTop: value,
                pagePaddingX: value,
                pagePaddingBottom: value,
              })
            }
          />
          <LineSpacingField
            label={t.lineSpacing}
            value={settings.bodyLineHeight}
            fontSize={typography.fontSize}
            onChange={(value) =>
              onTemplateSettingsChange({ bodyLineHeight: value })
            }
          />
        </div>
      </PopoverContent>
    </Popover>
  );
}
