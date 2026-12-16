import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";

import { ResumePreview } from "@/components/preview/resume-preview";
import { ResumeThumbnail } from "@/components/preview/resume-thumbnail";
import zh from "@/i18n/locales/zh.json";
import { createTemplatePreviewResumes } from "@/lib/template-preview-resume";
import {
  createTemplateSettings,
  getBuiltInTemplates,
  getTemplateById,
} from "@/lib/templates";

function element(root: Element, selector: string) {
  const result = root.querySelector<HTMLElement>(selector);
  if (!result) throw new Error(`Missing ${selector}`);
  return result;
}

it.each([...getBuiltInTemplates(zh).map((template) => template.id), "sidebar"])(
  "uses the same section line heights for measurement and export in %s",
  (layout) => {
    const resume = createTemplatePreviewResumes(zh).earlyCareer;
    const education = resume.sections.find(
      (section) => section.kind === "education",
    )!;
    const project = resume.sections.find(
      (section) => section.kind === "project",
    )!;
    const skills = resume.sections.find(
      (section) => section.kind === "simple_list",
    )!;
    resume.basic.summary = "Personal summary";
    project.items[0].description = "Project details";
    const template = getTemplateById(
      getBuiltInTemplates(zh),
      layout === "sidebar" ? "minimal" : layout,
    );
    if (layout === "sidebar") {
      template.layout = {
        ...template.layout,
        basicInfo: "sidebar",
        section: "boxed",
        timelineItemLayout: "inline",
      };
    }
    template.settings = createTemplateSettings(template.preset, {
      ...template.settings,
      bodyLineHeight: 1.6,
      sectionLineHeights: {
        basic: 1.25,
        [project.id]: 2.1,
        [skills.id]: 1.9,
      },
    });

    const root = document.createElement("div");
    root.innerHTML = renderToStaticMarkup(
      <ResumePreview
        resume={resume}
        t={zh}
        template={template}
        {...template.typography}
      />,
    );
    const flows = root.querySelectorAll("[data-resume-flow-content]");
    expect(flows).toHaveLength(2);
    for (const flow of flows) {
      const basic = element(flow, '[data-resume-section-id="basic"]');
      expect(getComputedStyle(element(basic, "h1")).lineHeight).toBe("1.25");
      const summary = Array.from(basic.querySelectorAll("p")).find(
        (p) => p.textContent === resume.basic.summary,
      );
      expect(summary?.style.lineHeight).toBe("1.25");

      const section = (id: string) =>
        element(flow, `[data-resume-section-id="${id}"]`);
      const projects = section(project.id);
      const items = element(projects, "[data-resume-items-list]");
      expect(items.style.gap).toBe(`${template.settings.itemGap}em`);
      expect(items.style.lineHeight).toBe("2.1");
      expect(element(projects, "h2").style.lineHeight).toBe("");
      expect(getComputedStyle(element(items, "h3")).lineHeight).toBe("2.1");
      expect(element(items, "p.resume-tone-body").style.lineHeight).toBe("2.1");
      expect(element(items, ".resume-rich-text").style.lineHeight).toBe("2.1");
      expect(
        element(section(skills.id), "[data-resume-items-list]").style
          .lineHeight,
      ).toBe("1.9");
      const educationItems = element(
        section(education.id),
        "[data-resume-items-list]",
      );
      expect(educationItems.style.lineHeight).toBe("");
      expect(
        element(educationItems, ".resume-rich-text").style.lineHeight,
      ).toBe("1.6");
      expect(element(flow, "[data-resume-sections-list]").style.gap).toBe(
        `${template.settings.sectionGap}em`,
      );
    }
  },
);

it("keeps separate settings for lists of the same kind in thumbnails", () => {
  const resume = createTemplatePreviewResumes(zh).earlyCareer;
  const skills = resume.sections.find(
    (section) => section.kind === "simple_list",
  )!;
  resume.sections = [
    { ...skills, id: "tools", items: [{ id: "tools-item", content: "Git" }] },
    skills,
  ];
  const template = getTemplateById(getBuiltInTemplates(zh), "minimal");
  template.settings = {
    ...template.settings,
    bodyLineHeight: 1.7,
    sectionLineHeights: { [skills.id]: 1.2 },
  };
  const root = document.createElement("div");
  root.innerHTML = renderToStaticMarkup(
    <ResumeThumbnail
      resume={resume}
      t={zh}
      template={template}
      {...template.typography}
    />,
  );
  const lists = root.querySelectorAll<HTMLElement>("[data-resume-items-list]");
  expect(Array.from(lists, (list) => list.style.lineHeight)).toEqual([
    "1.7",
    "1.2",
  ]);
  expect(element(root, "header").style.lineHeight).toBe("");
});
