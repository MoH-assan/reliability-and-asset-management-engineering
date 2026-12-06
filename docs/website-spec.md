# Interactive course website specification

The site helps students find a reliability activity, try it, and open the related lecture material. Course outcomes and assessment are governed by the instructor’s course specification. This document governs the public website.

| ID | Required behaviour | Acceptance evidence |
| --- | --- | --- |
| W1 | Open on a single list of interactive activities grouped by week. Keep each activity directly addressable, including the brake lab and the pump activities. | Open the homepage, follow every listed activity and confirm that the corresponding activity is visible. |
| W2 | Put a short, collapsed **Background** section above the controls. Provide the related slide preview from that section. | On a fresh visit, open Background and verify that its preview displays the relevant slide. |
| W3 | Let students navigate backward and forward in the preview, download the matching lecture PDF, and return to the activity. | Load a preview, move one slide forward and back, download the PDF, and close the viewer. Check that the launch and PDF match the current lecture on release. |
| W4 | The brake lab responds to pad life and shop time. Explain the 24-hour scheduled cost window separately from the 24-hour operating plot and show the cost assumptions in the activity. | The reference case shows $1,000 for the standard pads, $600 for the durable pads and $400 in durable-pad savings. With a 12-hour standard pad and two hours in the shop the standard pads save $100. Reset restores the reference case. |
| W5 | The pump exercises support live exploration. The lifetime editor shows the effect of changing a failure time, keeps the lecture dataset available on reset and displays the relevant lecture preview. | Change one of the ten lifetimes and observe a change to reliability. Reset restores the starting value. |
| W6 | Preserve existing activity URLs and fragments. The permanent course, slide and form URLs belong to the personal Pages site. The Week 1 PDF and preview use the same edition. | Run the upstream release verifier after publishing to confirm the permanent routes, dated evidence, PDF and preview. Check that Form links are student responder links. |

## Changing the site

Identify the affected requirement and write its acceptance criteria before editing. For a cross-course change, record the matching course requirement and the intended lecture or slide source ID. Update this specification when the intended website behaviour changes and preserve existing public URLs. Keep student-facing navigation focused on the activities.

For a feature, record requirements, implementation plan and validation together. See the [brake preview requirements](features/brake-slide-preview/requirements.md), [plan](features/brake-slide-preview/plan.md) and [validation](features/brake-slide-preview/validation.md) for an example.

Run the browser acceptance check from the repository root using `python scripts/verify_site.py`. It requires Playwright and Chromium. Run the course release verification when a change affects PDFs, slide previews or permanent links. Keep teaching-feedback responses and instructor material in private systems.
