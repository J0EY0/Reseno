import { AvatarPreview } from "@/components/preview/resume-preview-media";
import { ResumeDiffBadge } from "@/components/preview/resume-preview-diff-badge";
import { ResumeDiffText } from "@/components/preview/resume-preview-diff-text";
import {
  getDiffLabel,
  getResumeFallbackName,
} from "@/components/preview/resume-preview-model";
import type { AppMessages } from "@/i18n";
import {
  createContactHref,
  normalizeContactFieldType,
} from "@/lib/contact-links";
import { getSectionLineHeight } from "@/lib/templates";
import { cn } from "@/lib/utils";
import type {
  ResumeBasicInfo,
  ResumeDraftDiff,
  ResumeTemplateLayout,
  ResumeTemplateSettings,
} from "@/types/resume";

interface ContactItem {
  href?: string;
  id: string;
  text: string;
  richText?: boolean;
}

function getContactItems(basic: ResumeBasicInfo) {
  const items: ContactItem[] = [
    {
      id: "phone",
      text: basic.phone.trim(),
      href: createContactHref("phone", basic.phone) ?? undefined,
    },
    {
      id: "email",
      text: basic.email.trim(),
      href: createContactHref("email", basic.email) ?? undefined,
    },
    { id: "location", text: basic.location.trim(), richText: true },
    ...basic.customFields.map((field) => {
      const label = field.label.trim();
      const value = field.value.trim();

      return {
        id: `custom-${field.id}`,
        text: label && value ? `${label}: ${value}` : value || label,
        href: value
          ? (createContactHref(normalizeContactFieldType(field.type), value) ??
            undefined)
          : undefined,
      };
    }),
  ];

  return items.filter((item) => item.text);
}

function ContactItemText({
  enableLink,
  item,
}: {
  enableLink: boolean;
  item: ContactItem;
}) {
  if (!enableLink || !item.href) {
    return (
      <ResumeDiffText richText={item.richText} value={item.text} diffs={[]} />
    );
  }

  const opensNewTab =
    item.href.startsWith("http://") || item.href.startsWith("https://");

  return (
    <a
      href={item.href}
      className="text-inherit no-underline [font-kerning:none] hover:underline"
      target={opensNewTab ? "_blank" : undefined}
      rel={opensNewTab ? "noreferrer noopener" : undefined}
    >
      {item.text}
    </a>
  );
}

function ContactLine({
  className,
  enableLinks,
  items,
}: {
  className?: string;
  enableLinks: boolean;
  items: ContactItem[];
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div
      className={cn("flex flex-wrap justify-center gap-x-3 gap-y-1", className)}
    >
      {items.map((item, index) => (
        <span key={item.id} className="whitespace-nowrap">
          <ContactItemText item={item} enableLink={enableLinks} />
          {index < items.length - 1 ? (
            <span className="resume-tone-subtle ml-3">|</span>
          ) : null}
        </span>
      ))}
    </div>
  );
}

interface BasicInfoProps {
  basic: ResumeBasicInfo;
  basicDiffByField?: Map<string, ResumeDraftDiff>;
  enableContactLinks: boolean;
  layout: ResumeTemplateLayout;
  settings: ResumeTemplateSettings;
  t: AppMessages;
}

export function StandardBasicInfo({
  basic,
  basicDiffByField,
  enableContactLinks,
  layout,
  settings,
  t,
}: BasicInfoProps) {
  const lineHeight = getSectionLineHeight(settings, "basic");
  const isProfile = layout.basicInfo === "profile";
  const isLeftAligned = layout.basicInfo === "left";
  const isSplit = layout.basicInfo === "split";
  const avatarPosition = layout.avatarPosition;
  const isAvatarLeft = avatarPosition === "left";
  const avatarInwardOffset = Math.max(
    0,
    isAvatarLeft ? layout.avatarOffsetX : -layout.avatarOffsetX,
  );
  const avatarGap = `calc(${avatarInwardOffset}mm + 20px)`;
  const avatarTextInset = `calc(${layout.avatarWidth + avatarInwardOffset}mm + 20px)`;
  const hasAvatar = avatarPosition !== "none" && Boolean(basic.avatar.trim());
  const shouldFloatSideAvatar =
    hasAvatar && layout.basicInfo === "centered" && avatarPosition !== "center";
  const contactItems = getContactItems(basic);
  const headlineDiff = basicDiffByField?.get("headline");
  const summaryDiff = basicDiffByField?.get("summary");
  const avatar = hasAvatar ? (
    <AvatarPreview basic={basic} layout={layout} t={t} className="" />
  ) : null;
  const identityContent = (
    <>
      <h1
        className="font-extrabold tracking-(--resume-name-tracking)"
        style={{
          color: isProfile ? settings.bodyColor : settings.headingColor,
          fontSize: `${settings.nameScale}em`,
        }}
      >
        <ResumeDiffText
          richText
          value={basic.name || getResumeFallbackName(t)}
          diffs={[]}
        />
      </h1>
      {basic.headline || headlineDiff ? (
        <p
          className={cn(
            "resume-tone-muted font-medium",
            basic.headline ? "mt-2" : "resume-diff-empty-slot",
            isProfile && "tracking-[0.08em]",
            headlineDiff && "resume-diff-label-host",
          )}
          data-resume-diff-kind={headlineDiff?.kind}
          data-resume-diff-label={getDiffLabel(headlineDiff, t)}
          style={{ fontSize: `${Math.max(0.85, settings.bodyScale)}em` }}
        >
          <ResumeDiffBadge diff={headlineDiff} t={t} />
          <ResumeDiffText
            richText
            value={basic.headline}
            diffs={headlineDiff ? [headlineDiff] : []}
          />
        </p>
      ) : null}
    </>
  );
  const basicInfoContent = isSplit ? (
    <div className="grid min-w-0 grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] items-end gap-5">
      <div className="text-left">{identityContent}</div>
      <div className="min-w-0">
        <ContactLine
          items={contactItems}
          enableLinks={enableContactLinks}
          className="resume-tone-body mt-0 justify-end text-right"
        />
      </div>
    </div>
  ) : (
    <div
      className={cn(
        "min-w-0",
        isLeftAligned || (isProfile && hasAvatar && isAvatarLeft)
          ? "text-left"
          : "mx-auto text-center",
      )}
      style={
        shouldFloatSideAvatar
          ? {
              paddingInline: avatarTextInset,
            }
          : undefined
      }
    >
      {identityContent}
      <ContactLine
        items={contactItems}
        enableLinks={enableContactLinks}
        className={cn(
          "resume-tone-body mt-3",
          isLeftAligned && "justify-start",
        )}
      />
    </div>
  );

  return (
    <header
      data-resume-section-id="basic"
      className={cn(
        shouldFloatSideAvatar ? "flow-root" : "grid gap-4",
        isProfile && "overflow-hidden rounded-2xl px-5 py-5",
      )}
      style={{
        lineHeight,
        background: isProfile
          ? `linear-gradient(180deg, ${settings.dividerColor}18, transparent 68%)`
          : undefined,
      }}
    >
      {avatar && avatarPosition === "center" ? (
        <div className="grid justify-items-center gap-3 text-center">
          {avatar}
          {basicInfoContent}
        </div>
      ) : shouldFloatSideAvatar ? (
        <>
          <div
            style={{
              float: avatarPosition,
              [isAvatarLeft ? "paddingRight" : "paddingLeft"]: avatarGap,
            }}
          >
            {avatar}
          </div>
          {basicInfoContent}
        </>
      ) : avatar ? (
        <div
          className={cn(
            "grid items-start gap-5",
            isAvatarLeft
              ? "grid-cols-[auto_minmax(0,1fr)]"
              : "grid-cols-[minmax(0,1fr)_auto]",
          )}
          style={{ columnGap: avatarGap }}
        >
          {isAvatarLeft ? avatar : null}
          <div className="min-w-0">{basicInfoContent}</div>
          {!isAvatarLeft ? avatar : null}
        </div>
      ) : (
        basicInfoContent
      )}

      {basic.summary || summaryDiff ? (
        <p
          className={cn(
            "resume-tone-body text-left",
            shouldFloatSideAvatar && "mt-4",
            !basic.summary && "resume-diff-empty-slot",
            summaryDiff && "resume-diff-label-host",
          )}
          data-resume-diff-kind={summaryDiff?.kind}
          data-resume-diff-label={getDiffLabel(summaryDiff, t)}
          style={{
            fontSize: `${settings.bodyScale}em`,
            lineHeight: lineHeight ?? settings.bodyLineHeight,
          }}
        >
          <ResumeDiffBadge
            diff={summaryDiff}
            t={t}
            style={{
              right:
                shouldFloatSideAvatar && !isAvatarLeft
                  ? avatarTextInset
                  : undefined,
            }}
          />
          <ResumeDiffText
            richText
            value={basic.summary}
            diffs={summaryDiff ? [summaryDiff] : []}
          />
        </p>
      ) : null}
    </header>
  );
}

export function SidebarBasicInfo({
  basic,
  basicDiffByField,
  enableContactLinks,
  layout,
  settings,
  t,
}: BasicInfoProps) {
  const lineHeight = getSectionLineHeight(settings, "basic");
  const contactItems = getContactItems(basic);
  const headlineDiff = basicDiffByField?.get("headline");
  const summaryDiff = basicDiffByField?.get("summary");
  const avatar =
    layout.avatarPosition === "none" ? null : (
      <AvatarPreview
        basic={basic}
        layout={layout}
        t={t}
        className="mx-auto bg-white/10"
      />
    );

  return (
    <aside
      data-resume-section-id="basic"
      className="flex min-h-[297mm] flex-col gap-8 px-7 py-10 text-white"
      style={{ backgroundColor: settings.surfaceColor, lineHeight }}
    >
      {avatar}

      <div className="grid gap-2">
        <h1
          className="font-semibold tracking-[-0.03em]"
          style={{ fontSize: `${settings.nameScale}em` }}
        >
          <ResumeDiffText
            richText
            value={basic.name || getResumeFallbackName(t)}
            diffs={[]}
          />
        </h1>
        {basic.headline || headlineDiff ? (
          <p
            className={cn(
              "text-white/75",
              !basic.headline && "resume-diff-empty-slot",
              headlineDiff && "resume-diff-label-host",
            )}
            data-resume-diff-kind={headlineDiff?.kind}
            data-resume-diff-label={getDiffLabel(headlineDiff, t)}
            style={{ fontSize: `${settings.bodyScale}em` }}
          >
            <ResumeDiffBadge diff={headlineDiff} t={t} />
            <ResumeDiffText
              richText
              value={basic.headline}
              diffs={headlineDiff ? [headlineDiff] : []}
            />
          </p>
        ) : null}
      </div>

      {contactItems.length > 0 ? (
        <div className="grid gap-2">
          <p
            className="font-semibold"
            style={{ fontSize: `${settings.sectionTitleScale}em` }}
          >
            {t.resumePreviewContactTitle}
          </p>
          <div
            className="grid gap-1.5 text-white/90"
            style={{
              fontSize: `${settings.metaScale}em`,
              lineHeight: lineHeight ?? settings.bodyLineHeight,
            }}
          >
            {contactItems.map((item) => (
              <ContactItemText
                key={item.id}
                item={item}
                enableLink={enableContactLinks}
              />
            ))}
          </div>
        </div>
      ) : null}

      {basic.summary || summaryDiff ? (
        <div className="grid gap-2">
          {basic.summary ? (
            <p
              className="font-semibold"
              style={{ fontSize: `${settings.sectionTitleScale}em` }}
            >
              {t.resumePreviewSummaryTitle}
            </p>
          ) : null}
          <p
            className={cn(
              "text-white/80",
              !basic.summary && "resume-diff-empty-slot",
              summaryDiff && "resume-diff-label-host",
            )}
            data-resume-diff-kind={summaryDiff?.kind}
            data-resume-diff-label={getDiffLabel(summaryDiff, t)}
            style={{
              fontSize: `${settings.bodyScale}em`,
              lineHeight: lineHeight ?? settings.bodyLineHeight,
            }}
          >
            <ResumeDiffBadge diff={summaryDiff} t={t} />
            <ResumeDiffText
              richText
              value={basic.summary}
              diffs={summaryDiff ? [summaryDiff] : []}
            />
          </p>
        </div>
      ) : null}
    </aside>
  );
}
