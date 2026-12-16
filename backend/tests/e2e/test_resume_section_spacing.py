from __future__ import annotations

import os
from urllib.parse import urlparse

import pytest
from playwright.sync_api import Browser, Locator, expect

from tests.e2e.browser_support import authenticated_context

pytestmark = pytest.mark.skipif(
    os.getenv("RUN_BROWSER_E2E") != "1",
    reason="set RUN_BROWSER_E2E=1 to run browser integration tests",
)


def test_independent_section_spacing_survives_save_and_print(
    browser: Browser,
    workspace_servers: tuple[str, str],
) -> None:
    base, seed = workspace_servers
    context = authenticated_context(
        browser, locale="zh-CN", viewport={"width": 1440, "height": 940}
    )
    page = context.new_page()
    try:
        document = page.request.get(f"{base}/api/resumes/{seed}").json()["data"][
            "resume"
        ]["resume"]
        document["sections"] = [
            {
                "id": key,
                "kind": "simple_list",
                "title": title,
                "items": [
                    {"id": f"{key}-item", "content": "<p>Python<br>TypeScript</p>"}
                ],
            }
            for key, title in [("skills", "专业技能"), ("tools", "开发工具")]
        ]
        created = page.request.post(
            f"{base}/api/resumes",
            data={
                "documentLocale": "zh",
                "resume": document,
                "template": "minimal",
                "typography": {"fontFamily": "inter", "fontSize": 16},
                "templateSettings": {"bodyLineHeight": 1.5, "bodyScale": 1},
            },
        )
        assert created.ok, created.text()
        resume_id = created.json()["data"]["resume"]["id"]
        page.goto(f"{base}/resume/{resume_id}", wait_until="networkidle")

        def button(title: str) -> Locator:
            return page.get_by_role("button", name=title, exact=True)

        def content(section_id: str) -> Locator:
            return page.locator(
                '[data-export-root="resume-page"] '
                f'[data-resume-section-id="{section_id}"] '
                "[data-resume-items-list]"
            ).first

        def set_spacing(title: str, value: str) -> None:
            button(title).click()
            field = page.get_by_role("textbox", name="行距", exact=True)
            field.fill(value)
            field.press("Enter")
            expect(field).to_have_value(value)
            page.keyboard.press("Escape")
            expect(field).not_to_be_visible()

        expect(content("tools")).to_have_css("line-height", "24px")
        set_spacing("专业技能: 行距", "24")
        expect(content("skills")).to_have_css("line-height", "32px")
        expect(content("tools")).to_have_css("line-height", "24px")
        expect(button("专业技能: 展开或收起模块")).to_have_attribute(
            "aria-expanded", "false"
        )

        button("基本信息: 行距").click()
        slider = page.get_by_role("slider", name="行距", exact=True)
        slider.press("Home")
        expect(slider).to_have_attribute("aria-valuenow", "1.1")
        page.keyboard.press("Escape")
        expect(slider).not_to_be_visible()
        set_spacing("格式", "15")
        expect(content("skills")).to_have_css("line-height", "32px")
        expect(content("tools")).to_have_css("line-height", "20px")
        with page.expect_response(
            lambda response: (
                response.request.method == "PUT"
                and urlparse(response.url).path == f"/api/resumes/{resume_id}"
            )
        ) as saving:
            page.keyboard.press("ControlOrMeta+s")
        assert saving.value.ok, saving.value.text()
        settings = saving.value.json()["data"]["resume"]["templateSettings"]
        assert settings["sectionLineHeights"] == {"skills": 2, "basic": 1.1}
        page.reload(wait_until="networkidle")
        expect(content("skills")).to_have_css("line-height", "32px")
        button("专业技能: 行距").click()
        button("跟随整份简历的行距").click()
        expect(content("skills")).to_have_css("line-height", "20px")
        page.keyboard.press("Escape")
        expect(slider).not_to_be_visible()
        page.keyboard.press("ControlOrMeta+z")
        expect(content("skills")).to_have_css("line-height", "32px")

        page.goto(f"{base}/pdf-export?resumeId={resume_id}&documentLocale=zh")
        page.wait_for_selector("[data-pdf-ready='true']")
        page.emulate_media(media="print")
        expect(content("skills")).to_have_css("line-height", "32px")
        expect(content("tools")).to_have_css("line-height", "20px")
    finally:
        context.close()
