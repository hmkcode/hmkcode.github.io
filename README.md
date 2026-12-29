# HMKCode — homepage and C.O.D.E. publishing guide

Upload the extracted files to the root of the existing GitHub Pages repository, overwriting only matching files. Do not remove other existing posts or images. The supplied source archive contained three posts; keep any additional content already in GitHub. The `CNAME` is retained for the production domain. GitHub Pages builds the source — no local Ruby installation is needed.

## Select the homepage feature

Edit `_config.yml`.

Automatic newest eligible article (default):

```yaml
homepage:
  featured_mode: latest
  featured_post: ""
  scope: current
  latest_limit: 8
```

Manually feature a specific article, using its existing permalink (not its filename):

```yaml
homepage:
  featured_mode: selected
  featured_post: "/ai/backpropagation-step-by-step/"
  scope: current
  latest_limit: 8
```

An explicitly selected published post may be from either era. If the URL is not found, selection falls back to the latest eligible article. Alternatively leave `featured_post: ""` in selected mode and add `featured: true` to one eligible article's front matter; if several are marked, the newest wins. Latest mode ignores pins.

`scope: current` includes current editorial articles and preserves the separate older programming archive. Use `scope: all` to include all posts in the automatic feature and latest articles list. The featured post is not duplicated in the latest list.

## Publish a post

Sample front matter (the example image path must exist; upload your own file first):

```yaml
---
layout: post
title: "What I learned from an AI experiment"
date: 2026-12-29 12:00:00 +0300
categories: ai
pillar: experiments
tags: [experiments, ai, agents]
image: /images/ai/my-experiment-cover.jpg
image_alt: "Describe the image"
description: "A short, useful summary of the article."
---
```

Put the content into a dated Markdown file inside `_posts/`. Keep the original category for existing posts, since categories are part of the site's permalink pattern.

| Type | Primary field | Meaning |
| --- | --- | --- |
| C | `pillar: curiosity` | Questions and explanations |
| O | `pillar: observations` | Patterns, reflections and perspectives |
| D | `pillar: discoveries` | Findings and unexpected insights |
| E | `pillar: experiments` | Hands-on trials and working examples |

Use one primary pillar per post. The single-letter codes C/O/D/E also work. If the primary field is omitted, the first recognized pillar in tags or categories is used. Use the full canonical pillar name in `tags` if you also want it in Jekyll's topic tag index. Set `era: legacy` for original tutorials that should remain in the old collection. A valid pillar otherwise marks an article as current.

The explicit `image` (or `cover` or `thumbnail`) is preferred, and used on the homepage and latest article cards. Use a root-relative image path without the domain, or an HTTPS URL. A plain first HTML/Markdown image is attempted as a fallback; for posts with Liquid-generated image URLs, set `image` explicitly. An optional `cover_panel` of human, gradient, writing, or agent selects the existing brand illustration if no explicit image is provided. Without a usable image, the feature is text-only.

Article pages link their pillar to the C.O.D.E. sections on the Tags page. The AI archive also has filters for the four types. Legacy articles retain their original URLs and archive placement.

## Notes

The uploaded ZIP lacked the opening assets for the two web tutorials, so original static diagrams were added for both and used in their opening image and cover fields. The draggable points diagram is explanatory, not an animated GIF. Backpropagation uses the original neural-network cover supplied in the ZIP. Existing article dates, categories, branding, analytics snippet, and production domain were retained, except the site URL now uses HTTPS and local AI image paths use the baseurl-safe relative_url filter.

A local Jekyll build was not available in the editing environment. Check the GitHub Pages build in Actions after uploading.
