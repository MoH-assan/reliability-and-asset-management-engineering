"""Verify the student journeys in docs/website-spec.md."""

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urldefrag, urljoin, urlsplit

from playwright.sync_api import expect, sync_playwright


class SiteHandler(SimpleHTTPRequestHandler):
    def log_message(self, *_args):
        pass


def verify_preview(page, activity, *, navigate=False):
    background = activity.locator("details.lab-background")
    expect(background).to_have_count(1)
    assert background.get_attribute("open") is None, "W2: Background opened before student action"
    background.get_by_text("Background", exact=True).click()
    trigger = background.get_by_role("button", name="Preview the related course slide")
    target = int(trigger.get_attribute("data-preview-page"))
    trigger.click()

    viewer = page.get_by_role("dialog")
    expect(viewer.locator(".preview-slide")).to_be_visible()
    expect(viewer.get_by_role("heading")).to_contain_text(f"Slide {target} of")
    if navigate:
        viewer.get_by_role("button", name="Next").click()
        expect(viewer.get_by_role("heading")).to_contain_text(f"Slide {target + 1} of")
        expect(viewer.locator(".preview-slide")).to_be_visible()
        viewer.get_by_role("button", name="Previous").click()
        expect(viewer.get_by_role("heading")).to_contain_text(f"Slide {target} of")
        with page.expect_download() as event:
            viewer.get_by_role("link", name="Download PDF").click()
        with event.value.path().open("rb") as pdf:
            assert pdf.read(5) == b"%PDF-", "W3: preview download is not a PDF"
    viewer.get_by_role("button", name="Close").click()
    expect(viewer).to_be_hidden()
    expect(trigger).to_be_focused()


def verify_site(page, base):
    page.goto(base)
    directory = page.get_by_role("main")
    expect(directory.get_by_role("heading", name="Interactive material", exact=True)).to_be_visible()
    hrefs = [entry.get_attribute("href") for entry in directory.locator(".course-activities a").all()]
    brake = "Labs/brake-costs.html"
    pumps = "Labs/reliability-activities.html#lab-edit"
    assert {brake, pumps} <= set(hrefs), "W1: brake and pump lifetime activities must stay directly accessible"
    assert len(hrefs) == len(set(hrefs)), "W1: duplicate activity links"

    for href in hrefs:
        target = urljoin(base, href)
        assert urlsplit(target).netloc == urlsplit(base).netloc, f"W1: activity leaves the website: {href}"
        same_document = urldefrag(page.url).url == urldefrag(target).url
        response = page.goto(target)
        assert same_document or (response and response.ok), f"W1: could not load {href}"
        expect(page).to_have_url(target)
        fragment = urlsplit(target).fragment
        activity = (page.locator(f'[id="{fragment}"]') if fragment
                    else page.locator("main"))
        expect(activity.get_by_role("heading", level=1)).to_be_visible()
        verify_preview(page, activity, navigate=href in (brake, pumps))

    page.goto(urljoin(base, brake))
    expect(page.get_by_text("Model assumptions", exact=True)).to_be_visible()
    expect(page.locator(".brake-clock-note")).to_contain_text("24 operating hours")
    expect(page.locator(".brake-clock-note")).to_contain_text("24 scheduled hours")
    costs = page.locator("#brakeCostStatus")
    expect(costs).to_contain_text("Standard pads cost $1,000")
    expect(costs).to_contain_text("With durable pads at $600, the durable option saves $400")
    page.locator("#brakeLife").fill("12")
    expect(costs).to_contain_text("the standard option saves $100")
    page.get_by_role("button", name="Reset to lecture case").click()
    page.locator("#brakeService").fill("8")
    expect(costs).to_contain_text("$800 for 8 h of lost service")
    page.get_by_role("button", name="Reset to lecture case").click()
    expect(costs).to_contain_text("the durable option saves $400")

    page.goto(urljoin(base, pumps))
    lifetimes = page.locator("#editSliders input")
    expect(lifetimes).to_have_count(10)
    reliability = page.locator("#editR")
    expect(reliability).to_have_text("0.40")
    lifetimes.first.fill("300")
    expect(reliability).to_have_text("0.50")
    page.get_by_role("button", name="Reset to the lecture data").click()
    expect(reliability).to_have_text("0.40")
    print(f"Website acceptance checks W1–W5 passed for {len(hrefs)} activities.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--channel", help="Optional installed browser channel, such as msedge")
    parser.add_argument("--url", help="Verify an already published website instead of this checkout")
    args = parser.parse_args()
    handler = partial(SiteHandler, directory=Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        worker = Thread(target=server.serve_forever, daemon=True)
        worker.start()
        try:
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(channel=args.channel)
                try:
                    base = args.url or f"http://127.0.0.1:{server.server_port}/"
                    verify_site(browser.new_page(), base.rstrip("/") + "/")
                finally:
                    browser.close()
        finally:
            server.shutdown()
            worker.join()


if __name__ == "__main__":
    main()
