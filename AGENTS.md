# Interactive course website

Read [the website specification](docs/website-spec.md) before revising the activity list, labs, previews or public links. Identify the requirement and its acceptance check before editing. When the behaviour changes, update the specification and the check with the implementation. Keep the course material and website aligned through the instructor’s course specification and preserve published links.

Record each feature’s requirements, implementation plan and validation together. Use the [brake preview feature](docs/features/brake-slide-preview/requirements.md) as the example. After validation, record the results and review the shared course roadmap with the course source maintainer.

Run `python scripts/verify_site.py` for the browser acceptance checks. For changes to PDFs, previews or permanent links, also run the instructor’s course release verification against the live website.
