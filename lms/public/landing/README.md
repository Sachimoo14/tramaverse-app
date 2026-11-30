# Public home

Source: the user's `autohtml-project.zip`, with its original 1920 × 11017
artboard. `PublicLanding.vue` renders it only for guests on the Courses route;
`?catalog=1` opens the existing course catalogue. Signed-in views are unchanged.

`integration.js` connects account actions and course cards to existing LMS
routes. Published course data comes from the existing Courses resource through
same-origin messages; it does not introduce a backend endpoint.

The ZIP contains empty SVGs for the hero, benefit panels, several decorations,
and feature illustrations. CSS fragments of the supplied `Landing.png`
(`reference.png`) fill those areas. When original assets become available,
replace the empty SVGs and remove their corresponding fragment entries in
`integration.js`. The ZIP also does not include its Poppins/Inter font files;
text currently uses the exported CSS font fallbacks.

The artboard scales proportionally to the available width, retaining the
desktop composition on small screens rather than inventing a different layout.

The iframe spans the viewport. Its central artboard retains the previous 1320px
maximum content scale. Header background/navigation and footer extend separately
to both viewport edges; side decorations remain pinned to those edges.
The artboard viewport clips its unscaled layout box to prevent overflow.
Integration CSS scopes course typography and keeps order buttons inside cards.
Feature rows have extra spacing before the following content.

The FAQ uses native details/summary elements, initially closed, with one answer
open at a time. FAQ and footer flow together in the landing tail; ResizeObserver
updates the frame height when an answer is toggled so the footer cannot overlap.

The footer is semantic HTML in index.html. Header and footer navigation share
the menu definition in integration.js. Section links send a scroll request to
the parent LMS container. WhatsApp, email, and the supplied Instagram profile
are real anchors. Unconfirmed social profiles retain their icons without links.

The iframe document and integration assets use versioned URLs to prevent the
browser from reusing an older static FAQ or footer after an update.

Original footer illustrations and social icons are retained. The cat/owl pair
aligns with the copyright divider. Edge decorations are kept within the artboard.
Sections fade in once when the parent viewport reaches them; no extra owl
characters are inserted. Reduced motion disables reveal transitions.

The supplied Section 3 PNG replaces the benefit composite at its original
coordinates, including its embedded heading/description. The large original rocket stays on the left; the supplied trail rocket sits
on the right beside the certificate panel. Group 493 is positioned to the left of
Task Lab as requested. Footer elements use a single 1920 x 1008 reference
layout, scaled together to the viewport to preserve the supplied arrangement.

Only the category group is enlarged (4%) and the footer reference layout is
set to 80%. The home content cap remains 1320px. Magnifier positioning follows
the top-left corner of the Task Lab illustration. Existing transitions and
interactive links are preserved.

The footer uses the supplied Vector 14 PNG background, offset down by 48
reference pixels. The text/artwork stage follows the same lower inset and 80%
ratio; the main home scale is unchanged.
