/* Contour Form 1 logic — source of truth: github.com/contour-tech/contour-education-signup-form-hubspot */
/* =========================================================
   KEEP THE FORM OUT OF SEARCH SNIPPETS
   Google wrote the free-trial page's search result description from the
   signed_up_by menu (Tech ticket #5673, 20 Oct 2026): its staff names sit in
   the rendered page while that question is hidden from visitors, and Google
   reads hidden text. data-nosnippet keeps everything inside an element out of
   snippets, so Google falls back to the page's own meta description.
   Google reads the attribute both before and after rendering, and asks that
   script never add it to a node already on the page, only set it on a node as
   the node is inserted. So the Webflow container stays where it is under a new
   id, and a fresh node born with the attribute takes over the id the page's
   hbspt.forms.create targets. This runs as the file loads, before the page
   creates the form; the staff gate's panel lands in the same node.
   ========================================================= */
(function keepFormOutOfSnippets() {
  "use strict";
  var host = document.getElementById("contour-form1");
  // Guarded in the page itself already, or the form has drawn: leave it alone.
  if (!host || host.hasAttribute("data-nosnippet") || host.querySelector("form")) return;
  var target = document.createElement("div");
  target.setAttribute("data-nosnippet", "");
  host.id = "contour-form1-host";
  target.id = "contour-form1";
  host.appendChild(target);
})();
var ContourForm1Logic = function () {
  "use strict";
  var FIELD_SELECTORS = {
    contactType: '[name="web_form_contact_type"]',
    intakeYear: '[name="which_year_are_you_interested_in_tutoring_for_"]',
    location: '[name="state_territory_country"]',
    region: '[name="state"]',
    country: '[name="country_dropdown"]',
    programInterest: '[name="program_interest"]',
    interestedSubjects: '[name="web_form__interested_subject"]',
    campus: '[name="web_form__preferred_campuses"]',
    yearLevel: '[name="year_level"]',
    schoolText: '[name="school_text"]',
    schoolCode: '[name="school_code"]',
    acaraId: '[name="acara_id"]',
    lmsSchoolId: '[name="lms_school_id"]',
    canAddMoreSubjects: '[name="can_add_more_subjects"]',
    firstName: '[name="firstname"]',
    lastName: '[name="lastname"]',
    studentFirstName: '[name="student_first_name"]',
    studentLastName: '[name="student_last_name"]',
    emailTemp: '[name="email_2"]',
    studentEmail: '[name="student_email"]',
    guardianPhone: '[name="phone"]',
    studentPhone: '[name="student_phone_number"]',
    // The four dedicated guardian boxes behind the "Add" prompt on the
    // Student flow. Distinct from guardianPhone above, which is the visitor's
    // OWN phone box and only becomes the guardian's on the Guardian flow.
    addGuardianFirstName: '[name="guardian_s_first_name"]',
    addGuardianLastName: '[name="guardian_s_last_name"]',
    addGuardianEmail: '[name="guardian_email"]',
    addGuardianPhone: '[name="guardian_phone"]',
    noProgramWaitlist: '[name="join_no_program_waitlist"]',
    referral: '[name="referral"]',
    referralCodeEntered: '[name="referral_code_entered"]',
    contactMethod: '[name="how_did_they_contact_us"]',
    signedUpBy: '[name="signed_up_by"]',
    signedUpByOwnerId: '[name="signed_up_by_owner_id"]'
  };
  var FIELD_WRAPPER_CLASS = "hs-form-field";
  /* =========================================================
     FEATURE FLAGS
     -----------------------------------------------------------
     Flip a default below and push, or override per page without a deploy by
     setting the global before the form initialises:

       <script>window.ContourForm1Config = { progressiveSections: true };</script>

     which is worth having while the staging and production embeds still read
     the same file.
     ========================================================= */
  var FEATURE_DEFAULTS = {
    // Campaign links pre-fill a visitor HubSpot already knows. See CAMPAIGN
    // RECOGNITION. Only from a HubSpot email click unless the second is off.
    campaignRecognition: true,
    recognitionNeedsEmailClick: true,
    // Discloses the form a section at a time, each one arriving as the one
    // before it is answered. Switched on 22 Aug 2026 (Angad/Amitav liked the
    // brand-section reveal and asked for the section-by-section flow; Amrit),
    // and off again 23 Aug in favour of stepSections below — a form that
    // grows as you answer it never shows how much is left. The trigger is
    // parked, not deleted: flip this back on per page to compare.
    progressiveSections: false,
    // The stepper. Every section card is on the page from first paint, so the
    // length of the form is visible; the ones not yet reached are greyed and
    // shut, and exactly one card — the first unanswered one — is open. Angad,
    // 23 Aug 2026. Mutually exclusive with progressiveSections in practice:
    // if both are on, disclosure hides the very cards this wants to show.
    stepSections: true,
    // Headings above each section. Parked rather than deleted: the only one
    // actually wanted is the Student / Guardian split, and that ships as
    // personGroups below (Amrit, 20 Aug 2026).
    sectionHeaders: false,
    // Groups the contact fields into one "Contact Information" container
    // with a Student / Guardian tab strip on its top edge, so the labels
    // stop repeating whose field is whose (Luke, 19 Aug 2026; tab design
    // finalised by Amrit, 21 Aug 2026 — see PERSON GROUPS below).
    personGroups: true,
    // Which end of the segment band carries "Student Details" / "Guardian
    // Details". Left by default: it lands on the same grid line as the field
    // labels under it, so the band reads as a heading for the rows rather than
    // a note tucked into the corner (Angad, 25 Aug 2026). On puts it back on
    // the right, and the rule's taper turns round with it.
    personLabelRight: false,
    // The "This is you" pill on the segment header of whoever is filling the
    // form in. Off: the band is a name and a rule, which is quieter, and the
    // rule takes the room the pill used to (Angad, 25 Aug 2026). On restores
    // the pill and the rule starts past it, measured.
    personYouPill: false,
    // How "Student Details" / "Guardian Details" are set off from the field
    // labels under them. Two looks, each behind its own switch:
    //   personLabelOutline — the name inside a thin navy outline pill, the
    //     shape the site's own buttons wear. On by default (team feedback
    //     via Amrit, 4 Sep 2026).
    //   personLabelFill — the same pill filled solid navy with the name
    //     knocked out white, the section-header-theme2 treatment, and the
    //     separator rule beside it goes solid navy to match. Tried as the
    //     default and taken back the same day — the outline reads quieter
    //     against the field labels (Amrit, 4 Sep 2026). Implies the pill,
    //     so it stands alone or on top of outline.
    //   personLabelMarker — a lime highlighter stroke drawn behind the
    //     letters (Amrit, 1 Sep 2026). Off by default since the pill arrived.
    // Fill beats outline beats marker; with all three off the name is plain
    // text on the field labels' grid line.
    personLabelOutline: true,
    personLabelFill: false,
    personLabelMarker: false,
    // Holds the Student segment back until the guardian rows are answered,
    // the way the Guardian flow behaved until 8 Sep 2026. Off: picking
    // Guardian brings both bands in a beat apart, so the card shows
    // everything it still wants before the visitor starts typing (Angad,
    // 8 Sep 2026 — the Student rows arriving only after the guardian rows
    // were done made the form look finished when it wasn't). On restores
    // the gate; the reveal is then the Student band alone, on the beat the
    // guardian rows complete.
    studentSegmentAwaitsGuardian: false,
    // Renders the Interested Subjects checkboxes as selectable tiles in the
    // program-card language — navy fill and a blue tick when picked. Off
    // restores the plain native checkboxes (Angad's "dopeify" round, 22 Aug
    // 2026; the earlier wall-of-boxes concern is gone now that the matrix
    // filters the list down per student).
    subjectTiles: true,
    // Wraps the Study / Programs / Campus / Finish sections in card
    // containers with one-line answer summaries. Nothing folds a card
    // automatically any more: a card collapses only when the visitor presses
    // its header, and pressing again reopens it (Amrit, 1 Sep 2026).
    // Contact fields keep their existing personGroups box; the Student /
    // Guardian question stays bare as the form's opening line.
    sectionBoxes: true,
    // Section card headers in navy with the text knocked out white, instead
    // of the grey band with navy text. On by default (Amrit, 22 Aug); turn
    // off per page via window.ContourForm1Config if it doesn't land.
    sectionHeaderTheme2: true,
    // Raises the page's 768px cap on the form to 900px, so the widest campus
    // address fits one line in a half-width tile (Amrit, 23 Aug 2026).
    widerForm: true,
    // Ticks the program when only one is available for the location and year
    // level. Off: a program the student did not choose still reads as a
    // choice they made, and the tick landed while they were still filling the
    // section above — the handover code below stays for whoever turns this
    // back on (Amrit, 23 Aug 2026).
    autoSelectSingleProgram: false,
    // When the visitor has picked one program and another is also available
    // for their location, year level and intake, a small suggestion box under
    // the cards names the one they have not picked, with a "Show subjects"
    // button that ticks it. Interstate families were picking UCAT alone and
    // never learning the tutoring existed (Angad, 20 Sep 2026). A suggestion,
    // not a default: program_interest keeps meaning what the visitor chose,
    // so the coverage check and the routing built on it stay as they are.
    programNudge: true,
    // Ticks every program the visitor is eligible for the moment location,
    // year level and intake are in, so the whole offering is on screen
    // without a click. Stops the moment they touch a card themselves: an
    // untick stays unticked through later matrix changes, and the nudge row
    // above offers the brand back. The coverage check still holds — a ticked
    // program with no subject is an error that sends them back to the cards
    // to untick it (team decision, 21 Sep 2026). Supersedes
    // autoSelectSingleProgram.
    autoSelectAllPrograms: true,
    // Mirrors the answers into localStorage as they are given and offers them
    // back on the next visit from the same browser. On by default — see the
    // LOCAL DRAFT CACHE block for what is deliberately never stored.
    localDraft: true,
    // A pre-fill link already knows who the person is, so the "Are you a
    // Student / Guardian" question is answered before the page renders.
    // Hides it (keeping the answer) rather than showing a decision that has
    // already been made for them (Amrit, 22 Aug 2026).
    hideContactTypeOnPrefill: true,
    // A referral code is something a NEW visitor is given by a friend. Someone
    // arriving on their own pre-fill link has already signed up once, so the
    // box is an invitation to claim a discount they cannot have, and leaving
    // it on screen is the only reason anyone would try.
    hideReferralCodeOnPrefill: true,
    // The "Add a parent or guardian" prompt on the Student flow, and the four
    // guardian_* boxes it opens. They are HubSpot dependents of
    // web_form_contact_type = Student, so they only exist in the DOM on that
    // flow; this file moves them out of the dependent host — where HubSpot
    // renders them ABOVE the visitor's own rows — into their own block under
    // the Contact Information box, and keeps them shut until the prompt is
    // pressed. Off leaves the four boxes where HubSpot put them, which is why
    // the flag exists: a page whose form has not been published with the
    // fields yet is unaffected either way, and one that has can turn the
    // block off without a deploy (Amrit, 22 Sep 2026).
    addGuardianOnStudentFlow: true,
    // Locks Location and Year Level on a pre-fill link the way the email box
    // is locked — only where the record actually supplied one, and only until
    // the form itself clears it. See PREFILLED FIELD LOCK (Amrit, 22 Aug 2026).
    lockPrefilledStudyFields: true,
    // Hovering a campus card on desktop opens a small Google Maps popover
    // pinned to that campus's street address (Maps Embed API — no-cost tier,
    // key locked to this site's domains). Options with no bracketed address,
    // "Coming Soon" placeholders and the Online option never get one
    // (Amrit, 1 Sep 2026); "Address TBA" gets the suburb instead of a pin
    // (Amrit, 4 Sep 2026).
    campusMapHover: true,
    // Which voice the header bands speak in: the card titles, the section
    // pills, the Student / Guardian segment names and the subject summary's
    // column headings. Off by default — title case, natural letter shapes,
    // and "and" written as an ampersand, so the Programs card reads
    // "Programs & Subjects" (Amrit, 3 Sep 2026). On restores the caps look
    // the form shipped with, tracking and all.
    capsHeaders: false,
    // Checks the addresses this submission would create a contact for against
    // HubSpot before letting the form go. Parked with the DUPLICATE EMAIL
    // GUARD block — deduplication is moving to the backend, and this comes
    // back as the "email me my pre-fill link" enhancement.
    // duplicateEmailCheck: true
    // Asks the email-verify Cloud Function, as each email box is left,
    // whether the address can take mail: real domain, live mail server, not
    // a throwaway inbox. See EMAIL DELIVERABILITY CHECK (Amrit, 5 Sep 2026).
    emailDeliverabilityCheck: true,
    // A quiet note under the student's own email box, and a one line nudge
    // when the address looks like a school one; never blocks. See SCHOOL
    // EMAIL NOTE (Molly Maslen's ask, Josh 9 Dec 2026).
    schoolEmailNote: true,
    // Checks the STUDENT's email box against HubSpot as it is left, and acts
    // on what comes back: an address already held by a student is offered the
    // link that continues that signup, and one held by a parent or guardian is
    // sent to the field it belongs in. The guardian's own box is never checked
    // — a parent signing up a second child reuses it by design. See STUDENT
    // EMAIL RECOGNITION (Amrit, 18 Sep 2026).
    studentEmailRecognition: true,
    // Puts "Which year are you interested in tutoring for?" at the very top
    // of the form as two illustrated-card-sized tiles, 2026 and 2027, in the
    // Student / Guardian selector's own language, and holds the rest of the
    // form back until one is picked (Akshay via Amrit, 7 Sep 2026). The
    // native dropdown stays on the form, hidden, and carries the value; off
    // puts the dropdown back in Academic Details. See INTAKE YEAR GATE.
    intakeYearGate: true,
    // The navy tick disc on the picked intake tile's top-right corner. Off
    // by default: the blue fill and the white figure already say "picked"
    // (Amrit, 8 Sep 2026); on adds the badge for a trial.
    intakeYearBadge: false,
    // Folds the Intake Year card the moment the visitor touches the Contact
    // Information card below it, instead of waiting for Academic Details to
    // unlock. Off by default: Angad flagged it repeatedly (14-20 Sep 2026) as
    // making it hard to get back and change the year once it auto-closes.
    // With it off the card only folds on arrival (pre-fill, restored draft)
    // or from its own header — see intakeGateFoldable.
    intakeYearAutoFoldOnContact: false,
    // Whether a student-email check that could NOT be resolved holds the
    // submit. Off: an address we failed to look up goes through, the way it
    // did when the check was built.
    //
    // The lookup depends on a Cloud Function, HubSpot's search API and the
    // visitor's network. When any of those is having a bad minute the answer
    // is "unknown", and blocking on it means our outage stops every signup it
    // cannot resolve — losing the family silently, with no record left behind
    // for anyone to notice. A duplicate is cheap next to that: the backend
    // already dedupes, and manual review already exists for what slips past.
    // The panel still says we could not check; it just does not bar the door.
    blockOnUnresolvedEmailCheck: false
  };
  function featureEnabled(name) {
    var overrides = window.ContourForm1Config;
    if (overrides && Object.prototype.hasOwnProperty.call(overrides, name)) return !!overrides[name];
    return !!FEATURE_DEFAULTS[name];
  }
  // Settings with a value rather than a switch, overridden the same way:
  //   <script>window.ContourForm1Config = { animationStyle: "wipe-radial" };</script>
  var SETTING_DEFAULTS = {
    // Intake years the form no longer takes sign-ups for, comma separated.
    // Their tile is greyed and unpickable, the dropdown option disabled, and
    // a pre-filled, restored or linked closed year is moved to the coming
    // intake with Year Level cleared. See CLOSED INTAKE YEARS. Empty since
    // 17 Nov 2026: 2026 reopened for interview prep only (next setting).
    closedIntakeYears: "",
    // Intake years open for Medical & Dental Interviews (MD-INT) only, comma
    // separated. In such a year every other program and subject is greyed
    // and unpickable, its card saying "<year> intake closed". 2026 since
    // 17 Nov 2026, public and staff mode (Josh: "ONLY REOPEN MEDPREP
    // INTERVIEWS"). "" lifts it.
    interviewOnlyIntakeYears: "2026",
    // Exceptions to the interview-only years, each with its closing moment,
    // comma separated: "<year>|<state>|<program>|<closes, ISO time>". Until
    // that moment the program's subjects for that state stay pickable in that
    // year, as before 17 Nov; from it the year is interview-only there too, by
    // itself. QLD High School Tutoring for 2026 until midday on the last day
    // of QLD's second-last week, Sun 13 Dec 2026 12:00 Brisbane (02:00 UTC;
    // Brisbane has no daylight saving, so +10:00) (Wassim and Josh, 9 Dec
    // 2026). "" removes it.
    interviewOnlyReopenUntil: "2026|QLD|Education|2026-12-13T12:00:00+10:00",
    // How the intake-year figures fill under the pointer and on the pick.
    //   "fade"        — the fill fades in, slowly (default; Amrit, 8 Sep 2026)
    //   "wipe-radial" — a circle grows out from the centre until it covers
    //   "wipe-left"   — the fill sweeps in from the left, the program cards'
    //                   logo-tint wipe
    animationStyle: "fade",
    // Where the form's three Cloud Functions live. Overridden only by the
    // local test page (test/local-test.html?api=local), which runs them on
    // localhost so a change can be exercised before it is deployed.
    prefetchEndpoint: "https://australia-southeast1-hubspot-signup-form.cloudfunctions.net/contour-form1-prefetch",
    sendLinkEndpoint: "https://australia-southeast1-hubspot-signup-form.cloudfunctions.net/contour-form1-send-link",
    emailVerifyEndpoint: "https://australia-southeast1-hubspot-signup-form.cloudfunctions.net/contour-form1-email-verify"
  };
  function settingValue(name) {
    var overrides = window.ContourForm1Config;
    if (overrides && Object.prototype.hasOwnProperty.call(overrides, name) && overrides[name] != null) return String(overrides[name]);
    return SETTING_DEFAULTS[name];
  }
  /* =========================================================
     HEADER CASE
     -----------------------------------------------------------
     No header is authored in caps: every one of them is written in title
     case and put into caps by `text-transform`. So the capsHeaders flag has
     two jobs — swap the transform off in each rule that carries it, and fix
     up the wording that only the caps setting made read well.
     ========================================================= */
  // Caps read a size larger than they measure: every letter stands at cap
  // height, where title case spends most of its width down at x-height. So
  // the title-case setting takes a point back and the header keeps the
  // presence the caps had. Two points for the two headings a visitor
  // navigates by — the section card band and the Student / Guardian segment
  // — because one left them level with the field labels underneath, and a
  // header that measures the same as a label is not read as a header. Three
  // was tried and overshot: at 15px and 16px they read as headings borrowed
  // from another form (Amrit, 3 Sep 2026).
  function headerFontSize(capsFontSize, titleCaseFontSize) {
    if (featureEnabled("capsHeaders")) return capsFontSize + "px";
    return (titleCaseFontSize === undefined ? capsFontSize + 1 : titleCaseFontSize) + "px";
  }
  // Weight goes the other way from size. Caps need 700 because each letter
  // is doing the work alone at cap height; title case already has ascenders
  // and descenders drawing the eye, so that much weight blackens the band
  // and shouts. A title-case header reads as one on size and colour instead,
  // at a weight close to the body's own — Inter is variable here, so 600 and
  // 650 are real steps and not 700 rounded down.
  function headerFontWeight(capsWeight, titleCaseWeight) {
    return featureEnabled("capsHeaders") ? capsWeight : titleCaseWeight;
  }
  // The caps look also leans on tracking to stay legible; title case does
  // not, and wears the same tracking as a gap after every letter. Size,
  // tracking and transform all turn over together, so a rule hands in the
  // figures it used under caps and takes back the whole set.
  function headerCapsCss(capsFontSize, letterSpacing, titleCaseFontSize) {
    var caps = featureEnabled("capsHeaders");
    return "font-size: " + headerFontSize(capsFontSize, titleCaseFontSize) + "; letter-spacing: " + (caps ? letterSpacing : "0.01em") + "; text-transform: " + (caps ? "uppercase" : "none") + ";";
  }
  // Only the first letter of each word is touched. The labels are already
  // authored in title case, so lowercasing the rest of a word would buy
  // nothing and would flatten an acronym ("UCAT", "MedPrep") on the day one
  // reaches a header.
  function headerLabel(text) {
    if (featureEnabled("capsHeaders")) return text;
    return String(text == null ? "" : text).replace(/(^|\s)and(?=\s)/gi, "$1&").replace(/(^|[\s(\/-])([a-z])/g, function (all, before, letter) {
      return before + letter.toUpperCase();
    });
  }
  var VALID_LOCATIONS = ["VIC", "NSW", "QLD", "SA", "ACT", "TAS", "WA", "NT", "United Kingdom", "New Zealand", "Overseas"];
  // "Your Region" (the HubSpot `state` property) is a single-line text field
  // that opens when Your Location is United Kingdom. HubSpot can't render a
  // dropdown for a text property, so the options are built here from the
  // is_region rows of the Locations & Regions sheet in the 2027 Curriculum
  // Planning Matrix, and the code — not the name — is what gets submitted, so
  // the value joins straight back onto that sheet.
  //
  // Keyed by the Your Location value so a second region set (New Zealand) is a
  // data addition here plus a matching conditional in the HubSpot form editor.
  var REGIONS_BY_LOCATION = {
    "United Kingdom": [
      { code: "UK-LON", name: "London" },
      { code: "UK-SE", name: "South East" },
      { code: "UK-SW", name: "South West" },
      { code: "UK-EM", name: "East Midlands" },
      { code: "UK-WM", name: "West Midlands" },
      { code: "UK-EE", name: "East of England" },
      { code: "UK-NW", name: "North West" },
      { code: "UK-NE", name: "North East" },
      { code: "UK-YH", name: "Yorkshire and the Humber" },
      { code: "UK-WAL", name: "Wales" },
      { code: "UK-SCT", name: "Scotland" },
      { code: "UK-NIR", name: "Northern Ireland" }
    ]
  };
  // The twelve UK rows tile the whole country, so nobody living in the UK is
  // missing from the list. This is the escape hatch for the Crown dependencies
  // that sit outside it (Isle of Man, Jersey, Guernsey) and for a student who
  // doesn't know which region they're in — better a known sentinel than a
  // guess, and better than free text, which would drift away from the codes.
  var REGION_OTHER_CODE = "UK-OTH";
  var REGION_OTHER_NAME = "My region isn't listed";
  var REGION_PLACEHOLDER = "Please Select";
  // Hover keeps the Contour-blue accent (logo tint, border); the selected
  // state is a solid navy fill with white knockout content, styled in
  // injectProgramCardAccentStyles. accentSoft/accentContrast are unused by
  // the navy treatment but stay wired in case a wash returns.
  var PROGRAM_CARD_CONFIG = [{
    match: /education|tutoring/i,
    title: "High School Tutoring",
    description: "Expert tutoring to maximise your subject scores & ATAR",
    logoUrl: "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/6a0bbf0cd57f2b816bcc79fb_Final%20EDUCATION%20horizontal%20logo.svg",
    // Right-side clip of the hover tint so only the icon + "contour"
    // wordmark colours in, never the brand suffix. Measured per SVG: the
    // wordmark ends at x=362 and the suffix starts at x=380 in every logo,
    // so the clip sits at the x=371 midpoint of that gap over each width.
    logoTintRight: "45.4%",
    accent: "#3478F7",
    accentSoft: "rgba(215, 252, 61, 0.18)",
    accentContrast: "#0C3166"
  }, {
    match: /test\s*prep|selective/i,
    title: "Selective & Scholarship School Entry",
    description: "Prep for the Victorian selective entry and scholarship exams",
    logoUrl: "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/6a0bbed5fdbd2c829b5e4e7c_Final%20TESTPREP%20Charcoal%20horizontal%20logo.svg",
    logoTintRight: "41.8%",
    accent: "#3478F7",
    accentSoft: "rgba(215, 252, 61, 0.18)",
    accentContrast: "#0C3166"
  }, {
    match: /med\s*prep|ucat/i,
    title: "Med School Entry",
    description: "UCAT tutoring & interview prep for entry into medical/dental school",
    logoUrl: "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/6a0bbed5058c7ec65b1a454e_Final%20MEDPREP%20Charcoal%20horizontal%20logo.svg",
    logoTintRight: "39.9%",
    accent: "#3478F7",
    accentSoft: "rgba(215, 252, 61, 0.18)",
    accentContrast: "#0C3166"
  }];
  var UK_TOKEN = "United Kingdom";
  var UCAT_UK_PATTERN = /UCAT\s*\(UK\)/i;
  var UCAT_ANZ_PATTERN = /UCAT\s*\(ANZ\)/i;
  // 2027 Curriculum Planning Matrix (Wassim, 7 Aug 2026): region x year level
  // -> subject codes shown for intake 2027. Intake 2026 keeps the structured-
  // value logic (the matrix is a 2027 planning view and omits 2026-only
  // subjects like VSE Core).
  // Keyed by intake year — the matrix is the single authority for which
  // subjects a location/year-level sees, for every intake it covers. The
  // structured year:/state: tokens on option values are only a fallback for
  // intakes with no grid here (e.g. a future intake added in HubSpot before
  // this file learns about it). 2027 comes from the Planning Matrix's
  // Signup Matrix tab; 2026 mirrors the pre-rollout dropdown values
  // (the vetted 2026 behaviour) — edit the grid, not tokens.
  // Keyed by intake year — the matrix is the single authority for which
  // subjects a location/year-level sees, for every intake it covers. The
  // structured year:/state: tokens on option values are only a fallback for
  // intakes with no grid here (e.g. a future intake added in HubSpot before
  // this file learns about it). 2027 comes from the Planning Matrix's
  // Signup Matrix tab; 2026 was generated from the 2026 option tokens on
  // 2026-08-21 so behaviour stayed identical — edit the grid, not tokens.
  // VIC-MA10 (plain "Year 10 Maths") was dropped from the 2026 VIC Year 9/10
  // cells on 8 Sep 2026: it was a legacy HubSpot option swept in by that
  // generation, is in no Planning Matrix tab, and is not taught — only
  // Year 10 Advanced (VIC-MA1A) is (Aidann/Yatta, #sales-group-tech).
  // VSE Foundation (VSE-FOEN/FOMA/FOWR, Year 6) and VSE Mastery
  // (VSE-MAEN/MAMA/MAWR, Year 8) were dropped from the 2026 VIC cells on
  // 25 Sep 2026: both were discontinued at the end of T2 2026, and VSE Core
  // is the only 2026 Selective Entry signup now (Wassim).
  // On 2 Nov 2026 the 2026 Year 12 program finished (Amitav), so the 3/4
  // subjects came out of the 2026 Year 11 and Year 12 cells: the VCE 3/4
  // subjects (VIC) and the QCE Year 12 subjects (QLD). A 2026 Year 12 is left
  // with Med School Entry, so High School Tutoring greys out for them, and a
  // 2026 Year 11 keeps the 1/2 subjects (Josh).
  // The 2027 grid was re-cut from the Signup Matrix tab on 16 Sep 2026, when
  // acceleration pathways landed (Wassim, #sales-group-tech). A subject a
  // younger student can be accelerated INTO is now enrolment-only: it shows
  // on the Enrolment Matrix tab but not the Signup Matrix one, so it is not
  // a signup option. That took the cross-year options out of the Year 6-9
  // cells for VIC, QLD and NSW — a year level now offers its own subjects
  // (and, for Year 10 and up, the senior subjects it always did). Signup
  // eligibility is the only thing this grid answers, so Signup Matrix is the
  // tab to re-cut it from; the Enrolment Matrix tab is not for this form.
  var SUBJECT_MATRIX = { "2026": { "VIC": { "Year 6": ["VIC-MA07"], "Year 7": ["VIC-MA07", "VIC-MA08", "VSE-COEN", "VSE-COMA", "VSE-COWR"], "Year 8": ["VIC-MA08", "VIC-MA09"], "Year 9": ["VIC-MA09", "VIC-MA1A"], "Year 10": ["MD-INT", "UCAT-ANZ-CORE", "VCE-BI12", "VCE-CH12", "VCE-EL12", "VCE-EN12", "VCE-MM12", "VCE-PH12", "VCE-SM12", "VIC-MA1A"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE", "VCE-BI12", "VCE-CH12", "VCE-EL12", "VCE-EN12", "VCE-MM12", "VCE-PH12", "VCE-SM12"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "QLD": { "Year 6": ["QLD-MA07"], "Year 7": ["QLD-MA07", "QLD-MA08"], "Year 8": ["QLD-MA08", "QLD-MA09"], "Year 9": ["QLD-MA09", "QLD-MA1A"], "Year 10": ["MD-INT", "QCE-BI12", "QCE-CH12", "QCE-MM12", "QCE-PH12", "QCE-SM12", "QLD-MA1A", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "QCE-BI12", "QCE-CH12", "QCE-MM12", "QCE-PH12", "QCE-SM12", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "WA": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "SA": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "NSW": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "TAS": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "ACT": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "NT": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "NZ": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] }, "UK": { "Year 10": ["MD-INT", "UCAT-UK-CORE"], "Year 11": ["MD-INT", "UCAT-UK-CORE"], "Year 12": ["MD-INT", "UCAT-UK-MAST"], "Year 13": ["MD-INT", "UCAT-UK-MAST"], "Graduated": ["MD-INT", "UCAT-UK-MAST"] }, "INTERNATIONAL": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["MD-INT", "UCAT-ANZ-MAST"] } }, "2027": { "VIC": { "Year 5": ["VSC-EN05", "VSC-MA05", "VSC-WR05"], "Year 6": ["VSE-EN06", "VSE-MA06", "VSE-WR06"], "Year 7": ["VIC-EN07", "VIC-MA07", "VIC-SC07", "VSE-EN07", "VSE-MA07", "VSE-WR07"], "Year 8": ["VIC-EN08", "VIC-MA08", "VIC-SC08", "VSE-EN08", "VSE-MA08", "VSE-WR08"], "Year 9": ["VIC-EN09", "VIC-MA9A", "VIC-SC09"], "Year 10": ["MD-INT", "UCAT-ANZ-CORE", "VCE-BI12", "VCE-BI34", "VCE-CH12", "VCE-CH34", "VCE-EL12", "VCE-EL34", "VCE-EN12", "VCE-EN34", "VCE-MM12", "VCE-MM34", "VCE-PH12", "VCE-PH34", "VCE-SM12", "VCE-SM34", "VIC-EN10", "VIC-MA1A", "VIC-SC10"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE", "VCE-BI12", "VCE-BI34", "VCE-CH12", "VCE-CH34", "VCE-EL12", "VCE-EL34", "VCE-EN12", "VCE-EN34", "VCE-MM12", "VCE-MM34", "VCE-PH12", "VCE-PH34", "VCE-SM12", "VCE-SM34"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST", "VCE-BI34", "VCE-CH34", "VCE-EL34", "VCE-EN34", "VCE-MM34", "VCE-PH34", "VCE-SM34"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "QLD": { "Year 7": ["QLD-EN07", "QLD-MA07", "QLD-SC07"], "Year 8": ["QLD-EN08", "QLD-MA08", "QLD-SC08"], "Year 9": ["QLD-EN09", "QLD-MA9A", "QLD-SC09"], "Year 10": ["MD-INT", "QCE-BI12", "QCE-BI34", "QCE-CH12", "QCE-CH34", "QCE-MM12", "QCE-MM34", "QCE-PH12", "QCE-PH34", "QCE-SM12", "QCE-SM34", "QLD-EN10", "QLD-MA1A", "QLD-SC10", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "QCE-BI12", "QCE-BI34", "QCE-CH12", "QCE-CH34", "QCE-MM12", "QCE-MM34", "QCE-PH12", "QCE-PH34", "QCE-SM12", "QCE-SM34", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "QCE-BI34", "QCE-CH34", "QCE-MM34", "QCE-PH34", "QCE-SM34", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "WA": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "SA": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "NSW": { "Year 7": ["NSW-EN07", "NSW-MA07", "NSW-SC07"], "Year 8": ["NSW-EN08", "NSW-MA08", "NSW-SC08"], "Year 9": ["NSW-EN09", "NSW-MA09", "NSW-SC09"], "Year 10": ["HSC-BIOL", "HSC-CHEM", "HSC-MADV", "HSC-MAE1", "HSC-MAE2", "HSC-PHYS", "MD-INT", "NSW-EN10", "NSW-MA10", "NSW-SC10", "PRE-BIOL", "PRE-CHEM", "PRE-MADV", "PRE-MAE1", "PRE-PHYS", "UCAT-ANZ-CORE"], "Year 11": ["HSC-BIOL", "HSC-CHEM", "HSC-MADV", "HSC-MAE1", "HSC-MAE2", "HSC-PHYS", "MD-INT", "PRE-BIOL", "PRE-CHEM", "PRE-MADV", "PRE-MAE1", "PRE-PHYS", "UCAT-ANZ-CORE"], "Year 12": ["HSC-BIOL", "HSC-CHEM", "HSC-MADV", "HSC-MAE1", "HSC-MAE2", "HSC-PHYS", "MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "TAS": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "ACT": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "NT": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "NZ": { "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-CORE"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] }, "UK": { "Year 10": ["MD-INT", "UCAT-UK-MAST"], "Year 11": ["MD-INT", "UCAT-UK-MAST"], "Year 12": ["MD-INT", "UCAT-UK-MAST"], "Year 13": ["MD-INT", "UCAT-UK-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-UK-MAST"] }, "INTERNATIONAL": { "Year 10": ["MD-INT", "UCAT-ANZ-CORE"], "Year 11": ["MD-INT", "UCAT-ANZ-CORE"], "Year 12": ["MD-INT", "UCAT-ANZ-MAST"], "Year 13": ["MD-INT", "UCAT-ANZ-MAST"], "Graduated": ["GAMSAT", "MD-INT", "UCAT-ANZ-MAST"] } } };
  // UCAT enrolments are closed until later in September 2026 (Ramodh via Luke,
  // 12 Aug 2026). While closed, the Welcome Consultation scheduler is hidden
  // for UCAT students. Flip UCAT_ENROLMENTS_OPEN back to true when enrolments
  // reopen — nothing else needs changing.
  var UCAT_ENROLMENTS_OPEN = true;
  var UCAT_SUBJECT_CODES = ["UCAT-ANZ-CORE", "UCAT-ANZ-MAST", "UCAT-UK-CORE", "UCAT-UK-MAST"];
  // Only the 2026 intake gets a notice (Ramodh via Amitav, 19 Aug 2026). The
  // 2026 program has closed, so a 2026 UCAT signup is really a 2027 one and
  // needs explaining. A 2027 UCAT signup is an ordinary waitlist registration
  // like any other subject, so it gets no notice at all. Mastery is already
  // blocked on the 2026 intake, so only the Core cohort ever sees this.
  var UCAT_NOTICE_INTAKE = "2026";
  var UCAT_INTAKE_NOTE = "Our 2026 UCAT Program is now closed, and our 2027 UCAT Program starts in November. We will email you in October to book a free 35-minute 1-on-1 with a MedPrep Consultant (current med/dent student), where we'll get to know you, explain how our program works, and schedule your free trial classes for our 2027 UCAT Program!";
  // Welcome Consultation bookings are switched off for the AY27 intake while
  // consults are not live yet (Amitav, 16 Aug 2026). MedPrep and TestPrep
  // students see the yellow "open soon" note instead of the Calendly
  // scheduler. Flip WC_BOOKINGS_OPEN back to true to restore the scheduler —
  // nothing else needs changing.
  var WC_BOOKINGS_OPEN = true;
  var WC_OPEN_SOON_NOTE = "Welcome Consultation bookings open soon. You can still submit this form now. We'll be in touch once bookings open.";
  var CATEGORY_DISPLAY_ORDER = ["Mathematics", "Science", "English", "TestPrep", "MedPrep", "Other"];
  var CATEGORY_DISPLAY_NAMES = {
    TestPrep: "Selective & Scholarship School Entry",
    MedPrep: "Med School Entry"
  };
  function matrixLocationKey(location) {
    if (location === "United Kingdom") return "UK";
    if (location === "New Zealand") return "NZ";
    if (location === "Overseas") return "INTERNATIONAL";
    return location;
  }
  function subjectMatchesMatrix(classification, location, yearLevel, selectedIntakeYear) {
    // Returns true/false when the matrix rules, null when the caller should
    // fall back to the structured-value logic.
    // Test subjects (test:true) never appear in the planning matrix, so they
    // always take the structured-value path — otherwise the matrix would hide
    // them outright and every test round would need a code change here.
    if (classification.test) return null;
    if (!classification.code || !location || !yearLevel) return null;
    var byLocation = SUBJECT_MATRIX[selectedIntakeYear];
    if (!byLocation) return null;
    var byYear = byLocation[matrixLocationKey(location)];
    if (!byYear) return false;
    var codes = byYear[yearLevel];
    if (!codes) return false;
    return codes.indexOf(classification.code) !== -1;
  }
  function isUcatSubject(classification) {
    return !!classification.code && UCAT_SUBJECT_CODES.indexOf(classification.code) !== -1;
  }
  // AY26 UCAT rules (Amitav, 16 Aug 2026): students sitting UCAT in 2026 —
  // the Mastery cohort (Year 12/13/Graduated depending on region) — can no
  // longer sign up for the 2026 intake, so the MAST subjects are blocked
  // there. Year-11-and-younger AY26 UCAT signups (Core cohort) stay open and
  // are treated as AY27 signups downstream — no form change needed for them.
  var UCAT_BLOCKED_INTAKE = "2026";
  var UCAT_BLOCKED_CODES = ["UCAT-ANZ-MAST", "UCAT-UK-MAST"];
  // INTERVIEW-ONLY INTAKE YEARS (Josh, 17 Nov 2026): in a year listed in the
  // interviewOnlyIntakeYears setting only MD-INT can be picked. Checked here
  // because every eligibility path (program cards, subject list, the
  // add-more flag) already asks this function.
  var INTERVIEW_ONLY_CODE = "MD-INT";
  var ignoreInterviewOnly = false;
  function intakeYearInterviewOnly(value) {
    var year = String(value == null ? "" : value).trim();
    if (!year) return false;
    return String(settingValue("interviewOnlyIntakeYears") || "").split(",").map(function (s) {
      return s.trim();
    }).indexOf(year) !== -1;
  }
  // An interview-only year's exception (interviewOnlyReopenUntil) holds for
  // this subject: its year, state and program match and the closing moment
  // has not come. The clock is read at every check, so the exception ends on
  // time without a release.
  function interviewOnlyReopened(classification, selectedIntakeYear) {
    var year = String(selectedIntakeYear == null ? "" : selectedIntakeYear).trim();
    var now = Date.now();
    return String(settingValue("interviewOnlyReopenUntil") || "").split(",").some(function (entry) {
      var parts = entry.split("|").map(function (s) {
        return s.trim();
      });
      if (parts.length !== 4) return false;
      var closes = Date.parse(parts[3]);
      return parts[0] === year && parts[1] === classification.state && parts[2] === classification.program && !isNaN(closes) && now < closes;
    });
  }
  function ucatBlockedForIntake(classification, selectedIntakeYear) {
    if (!ignoreInterviewOnly && intakeYearInterviewOnly(selectedIntakeYear) && classification.code !== INTERVIEW_ONLY_CODE && !interviewOnlyReopened(classification, selectedIntakeYear)) return true;
    if (selectedIntakeYear !== UCAT_BLOCKED_INTAKE) return false;
    return !!classification.code && UCAT_BLOCKED_CODES.indexOf(classification.code) !== -1;
  }
  function subjectMatchesLocation(subjectState, selectedLocation) {
    if (!subjectState) return true;
    if (subjectState === "ANZ") return !!selectedLocation && selectedLocation !== UK_TOKEN;
    if (subjectState === "UK") return selectedLocation === UK_TOKEN;
    return subjectState === selectedLocation;
  }
  function subjectMatchesPrograms(subjectProgram, selectedPrograms) {
    if (subjectProgram === null) return true;
    return selectedPrograms.indexOf(subjectProgram) !== -1;
  }
  function subjectMatchesDelivery(classification) {
    // Term-only exists to keep the VCE "3/4 Intensive" duplicates of
    // Education subjects off the public form. MedPrep genuinely delivers
    // intensives (MD-INT flipped to delivery:Intensive with the 2027 matrix
    // rollout) and the planning matrix still lists them, so that brand is
    // exempt.
    if (classification.program === "MedPrep") return true;
    return classification.delivery === "Term";
  }
  // Test subjects exist so staff can run signup rounds without touching a real
  // offering. They must stay invisible to the public form.
  function subjectMatchesAudience(classification) {
    return !classification.test || isInternalMode();
  }
  function subjectMatchesIntake(classification, selectedIntakeYear) {
    if (!classification.intake) return true;
    if (!selectedIntakeYear) return true;
    return classification.intake.indexOf(selectedIntakeYear) !== -1;
  }
  function parseStructuredSubjectValue(rawValue) {
    if (!rawValue || rawValue.indexOf(":") === -1) return null;
    var pairs = rawValue.split("|");
    var parsed = {};
    for (var i = 0; i < pairs.length; i++) {
      var idx = pairs[i].indexOf(":");
      if (idx === -1) continue;
      var key = pairs[i].slice(0, idx).trim();
      var value = pairs[i].slice(idx + 1).trim();
      parsed[key] = value;
    }
    if (!parsed.code || !parsed.program) return null;
    return parsed;
  }
  function structuredYearListToLevels(yearStr) {
    if (!yearStr || yearStr === "ALL") return null;
    return yearStr.split(",").map(function (token) {
      var trimmed = token.trim();
      return trimmed === "Graduated" ? "Graduated" : "Year " + trimmed;
    });
  }
  // Category tokens drifted with the 2027 Curriculum Planning Matrix rollout:
  // TestPrep rows now carry category:English/Mathematics and MedPrep rows
  // carry category:Medical, which scattered Selective Entry options into the
  // Education blocks and rendered a raw "Medical" header. On-page grouping is
  // by brand, so program decides the bucket for TestPrep/MedPrep; Education
  // keeps the authored subject category (Mathematics/Science/English).
  function normalizeCategory(program, rawCategory) {
    if (program === "TestPrep") return "TestPrep";
    if (program === "MedPrep") return "MedPrep";
    if (rawCategory === "Medical") return "MedPrep";
    return rawCategory || program;
  }
  function classificationFromStructuredValue(parsed) {
    var state = !parsed.state || parsed.state === "ALL" ? null : parsed.state;
    var intake = parsed.intake ? parsed.intake.split(",").map(function (s) {
      return s.trim();
    }) : null;
    return {
      program: parsed.program,
      state: state,
      category: normalizeCategory(parsed.program, parsed.category),
      yearsShown: structuredYearListToLevels(parsed.year),
      delivery: parsed.delivery || "Term",
      intake: intake,
      test: parsed.test === "true",
      code: parsed.code,
      subject: parsed.subject || null,
      structured: true
    };
  }
  function parseStructuredCampusValue(rawValue) {
    if (!rawValue || rawValue.indexOf(":") === -1) return null;
    var pairs = rawValue.split("|");
    var parsed = {};
    for (var i = 0; i < pairs.length; i++) {
      var idx = pairs[i].indexOf(":");
      if (idx === -1) continue;
      var key = pairs[i].slice(0, idx).trim();
      var value = pairs[i].slice(idx + 1).trim();
      parsed[key] = value;
    }
    if (!parsed.code) return null;
    return parsed;
  }
  function classificationFromStructuredCampusValue(parsed) {
    return {
      code: parsed.code,
      state: !parsed.state || parsed.state === "ALL" ? null : parsed.state,
      country: parsed.country || null
    };
  }
  var formRoot = null;
  function q(selector) {
    return formRoot.querySelector(selector);
  }
  function qAll(selector) {
    return Array.prototype.slice.call(formRoot.querySelectorAll(selector));
  }
  function fieldWrapper(el) {
    if (!el) return null;
    return el.closest ? el.closest("." + FIELD_WRAPPER_CLASS) : null;
  }
  function showFieldWrapper(el) {
    var wrap = fieldWrapper(el);
    if (!wrap) return;
    // Only on the transition: these run on every re-evaluation, and a field
    // that re-announces itself each time someone types is a nuisance.
    var wasHidden = wrap.style.display === "none";
    wrap.style.removeProperty("display");
    releaseEmptyFieldset(wrap);
    if (wasHidden) playReveal(wrap);
  }
  function hideFieldWrapper(el) {
    var wrap = fieldWrapper(el);
    if (!wrap) return;
    wrap.style.display = "none";
    collapseEmptyFieldset(wrap);
  }
  // HubSpot wraps each row in a fieldset of its own. Hiding the only field
  // inside one leaves the fieldset standing with its own line box — the strip
  // of dead space above "Student Details" on a pre-fill link, where the "Are
  // you a" question is hidden (Amrit, 23 Aug). Reversed by showFieldWrapper,
  // so a question that comes back brings its row with it.
  function collapseEmptyFieldset(wrap) {
    // The wrapper is not a direct child of the fieldset — HubSpot puts a
    // dependent-field div in between — so walk up to the row it belongs to.
    var fieldset = wrap && wrap.closest ? wrap.closest("fieldset[class*=form-columns-]") : null;
    if (!fieldset || fieldsetHasVisibleField(fieldset)) return;
    fieldset.style.display = "none";
    fieldset.setAttribute("data-contour-empty-fieldset", "1");
  }
  function fieldsetHasVisibleField(fieldset) {
    var fields = fieldset.querySelectorAll(".hs-form-field");
    for (var i = 0; i < fields.length; i++) {
      if (fields[i].style.display !== "none") return true;
    }
    return false;
  }
  // Fields arrive after the fieldset was emptied: the Student Information
  // group renders into the same row a beat after the contact type is set. A
  // row that has been given something to show gets its height back.
  function syncEmptyFieldsets() {
    if (!formRoot) return;
    qAll("fieldset[data-contour-empty-fieldset]").forEach(function (fieldset) {
      if (fieldsetHasVisibleField(fieldset)) releaseEmptyFieldset(fieldset);
    });
  }
  function releaseEmptyFieldset(wrapOrFieldset) {
    var fieldset = wrapOrFieldset && wrapOrFieldset.closest ? wrapOrFieldset.closest("fieldset[data-contour-empty-fieldset]") : null;
    if (!fieldset) return;
    fieldset.style.removeProperty("display");
    fieldset.removeAttribute("data-contour-empty-fieldset");
  }
  function toggleFieldWrapper(el, shouldShow) {
    if (shouldShow) showFieldWrapper(el); else hideFieldWrapper(el);
  }
  function getValue(selector) {
    var el = q(selector);
    return el ? el.value || "" : "";
  }
  function getCheckedValues(selector) {
    return qAll(selector + ":checked").map(function (el) {
      return el.value;
    });
  }
  // Depth counter, not a boolean: the setters below nest (a location change
  // re-evaluates the subject list, which unticks options, each of which fires
  // its own events). Anything raised while this is non-zero is the form
  // editing itself — see the LOCAL DRAFT CACHE block for why that has to be
  // told apart from a keystroke.
  var programmaticEditDepth = 0;
  function isProgrammaticEdit() {
    return programmaticEditDepth > 0;
  }
  function asProgrammaticEdit(fn) {
    programmaticEditDepth++;
    try {
      return fn();
    } finally {
      programmaticEditDepth--;
    }
  }
  function setCheckboxChecked(inputEl, checked) {
    if (!inputEl) return;
    if (inputEl.checked !== checked) {
      // click() runs the browser's own activation behaviour, and the input and
      // change events that come out of it are the user agent's — they arrive
      // with isTrusted true, indistinguishable from a real tick without the
      // counter above.
      asProgrammaticEdit(function () {
        clickWithoutMovingPage(inputEl);
      });
    }
  }
  /* Activation focuses whatever it activated, and focusing something off
     screen scrolls the page to it. So a tick the form makes for itself — the
     default Student radio, a campus forced online — moved the page under the
     visitor: on the Interviews page, where the form sits 19,000px down, page
     load jumped straight to it a quarter-second after the embed hydrated.
     The click still has to happen (HubSpot's own listeners want the trusted
     input and change events out of it), so put the caret and the scroll back
     where they were instead. */
  function clickWithoutMovingPage(inputEl) {
    var previous = document.activeElement;
    var x = window.scrollX || window.pageXOffset || 0;
    var y = window.scrollY || window.pageYOffset || 0;
    inputEl.click();
    if (document.activeElement === inputEl && previous !== inputEl) {
      // Handing focus back to the body would be a focus() on an element that
      // may not take one; the radio giving it up is enough.
      if (previous && previous !== document.body && previous.focus) focusQuietly(previous);
      else if (inputEl.blur) inputEl.blur();
    }
    if ((window.scrollX || window.pageXOffset || 0) !== x || (window.scrollY || window.pageYOffset || 0) !== y) {
      window.scrollTo(x, y);
    }
  }
  function optionWrapper(inputEl) {
    return inputEl.closest(".contour-program-card") || inputEl.closest("li") || (inputEl.parentElement && inputEl.parentElement.tagName === "LABEL" ? inputEl.parentElement : null) || inputEl.parentElement;
  }
  function optionLabelText(inputEl) {
    var wrap = optionWrapper(inputEl);
    if (!wrap) return "";
    // textContent includes display:none elements, and the exclusion note keeps
    // its stale text after unblocking — so injected UI must be stripped or it
    // leaks into the subject summary chips and label matching.
    var clone = wrap.cloneNode(true);
    var injected = clone.querySelectorAll(".contour-subject-exclusion-note, .contour-info-tip");
    for (var i = 0; i < injected.length; i++) {
      injected[i].parentNode.removeChild(injected[i]);
    }
    return clone.textContent.trim();
  }
  function showOption(inputEl) {
    var wrap = optionWrapper(inputEl);
    if (wrap) wrap.style.removeProperty("display");
  }
  function hideOption(inputEl) {
    var wrap = optionWrapper(inputEl);
    if (wrap) wrap.style.display = "none";
    setCheckboxChecked(inputEl, false);
  }
  function setHiddenValue(selector, value) {
    var el = q(selector);
    if (!el) return;
    el.value = value;
    el.dispatchEvent(new Event("input", {
      bubbles: true
    }));
    el.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }
  function matchCardConfig(inputEl, index) {
    // The value names the program outright; the label text carries card copy ("UCAT tutoring")
    // that another card's pattern can catch.
    for (var v = 0; v < PROGRAM_CARD_CONFIG.length; v++) {
      if (PROGRAM_CARD_CONFIG[v].match.test(inputEl.value || "")) return PROGRAM_CARD_CONFIG[v];
    }
    var haystack = (inputEl.value || "") + " " + optionLabelText(inputEl);
    for (var i = 0; i < PROGRAM_CARD_CONFIG.length; i++) {
      if (PROGRAM_CARD_CONFIG[i].match.test(haystack)) return PROGRAM_CARD_CONFIG[i];
    }
    console.warn('Contour Form 1 logic: Program Interest option "' + haystack.trim() + "\" didn't match a known card pattern — falling back to positional order.");
    return PROGRAM_CARD_CONFIG[index] || null;
  }
  /* One Glen Waverley (Amitav and Wassim, 3 Nov 2026). HubSpot keeps three
     Glen Waverley campuses (Kingsway, Railway Parade and Springvale Road), and
     a student who picks Glen Waverley belongs at all three in the Learning
     Portal. So the form shows one "Glen Waverley" card: the first Glen option,
     relabelled. The other two stay in the form, hidden, and are ticked and
     unticked with it, so the submission carries all three codes. A known
     family holding any one of the three comes back with Glen Waverley ticked,
     and so with all three. Fewer than two Glen options on the form (HubSpot
     changed) means no merge: every option shows as it is. */
  var GLEN_CAMPUS_CODES = ["GLWK", "GLWR", "GLWS"];
  var GLEN_CAMPUS_NAME = "Glen Waverley";
  var GLEN_CAMPUS_ADDRESS = "Kingsway, Railway Parade or Springvale Road";
  var GLEN_OWN_ADDRESS_ATTR = "data-contour-own-address";
  var GLEN_BOUND_ATTR = "data-contour-glen-bound";
  var glenCampusSyncing = false;
  function isGlenCampusOption(opt) {
    return GLEN_CAMPUS_CODES.indexOf(getCampusClassification(opt).code) !== -1;
  }
  function glenCampusOptions() {
    var glens = qAll(FIELD_SELECTORS.campus).filter(isGlenCampusOption);
    return glens.length > 1 ? glens : [];
  }
  function glenPrimaryCampusOption() {
    var glens = glenCampusOptions();
    return glens.length ? glens[0] : null;
  }
  function isAbsorbedGlenCampusOption(opt) {
    var primary = glenPrimaryCampusOption();
    return !!primary && opt !== primary && isGlenCampusOption(opt);
  }
  // A campus's own premises: the address its HubSpot label carries, kept
  // aside on the Glen Waverley card, whose shown address is the merged one.
  function campusOwnAddress(opt) {
    var wrap = optionWrapper(opt);
    var span = wrap && wrap.querySelector(".contour-campus-address");
    if (span) return (span.getAttribute(GLEN_OWN_ADDRESS_ATTR) || span.textContent).trim();
    var match = optionLabelText(opt).match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    return match ? match[2].trim() : "";
  }
  // The card leads. A hidden Glen ticked on its own (HubSpot pre-filling a
  // known contact) brings the card and the third with it; with no leader,
  // any Glen ticked means all three.
  function syncGlenCampuses(leader) {
    var glens = glenCampusOptions();
    if (!glens.length || glenCampusSyncing) return;
    var primary = glens[0];
    var target;
    if (leader === primary) target = primary.checked;
    else if (leader) target = leader.checked || primary.checked;
    else target = glens.some(function (opt) {
      return opt.checked;
    });
    glenCampusSyncing = true;
    try {
      glens.forEach(function (opt) {
        setCheckboxChecked(opt, target);
      });
    } finally {
      glenCampusSyncing = false;
    }
  }
  function bindGlenCampusSync() {
    if (!formRoot || formRoot.hasAttribute(GLEN_BOUND_ATTR)) return;
    formRoot.setAttribute(GLEN_BOUND_ATTR, "true");
    formRoot.addEventListener("change", function (e) {
      var input = e.target;
      if (!input || input.tagName !== "INPUT" || input.type !== "checkbox") return;
      if (!input.matches || !input.matches(FIELD_SELECTORS.campus) || !isGlenCampusOption(input)) return;
      syncGlenCampuses(input);
    });
  }
  // A saved campus list (a draft, a known family) names whichever Glen it
  // holds; on this form all three ride on the one card.
  function glenPrefillValues(values) {
    var primary = glenPrimaryCampusOption();
    if (!primary || !values || !values.length) return values;
    var out = [];
    values.forEach(function (value) {
      var parsed = parseStructuredCampusValue(value);
      var mapped = parsed && GLEN_CAMPUS_CODES.indexOf(parsed.code) !== -1 ? primary.value : value;
      if (out.indexOf(mapped) === -1) out.push(mapped);
    });
    return out;
  }
  function enhanceCampusLabels() {
    var options = qAll(FIELD_SELECTORS.campus);
    var glenPrimary = glenPrimaryCampusOption();
    options.forEach(function (opt) {
      var wrap = optionWrapper(opt);
      // Rides on the Glen Waverley card; never a card of its own.
      if (wrap && glenPrimary && opt !== glenPrimary && isGlenCampusOption(opt)) wrap.style.display = "none";
      if (!wrap || wrap.querySelector(".contour-campus-address")) return;
      var span = wrap.querySelector("input + span");
      if (!span) return;
      var fullText = span.textContent;
      var match = fullText.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      if (!match) return;
      var mainText = match[1].trim();
      var addressText = match[2].trim();
      span.textContent = "";
      span.classList.add("contour-campus-label");
      var mainSpan = document.createElement("span");
      mainSpan.className = "contour-campus-name";
      // Inline because the live page only takes CSS shipped from this script.
      mainSpan.style.fontWeight = "700";
      mainSpan.textContent = opt === glenPrimary ? GLEN_CAMPUS_NAME : mainText;
      span.appendChild(mainSpan);
      span.appendChild(document.createTextNode(" "));
      var addressSpan = document.createElement("span");
      addressSpan.className = "contour-campus-address";
      addressSpan.textContent = opt === glenPrimary ? GLEN_CAMPUS_ADDRESS : addressText;
      if (opt === glenPrimary) {
        addressSpan.setAttribute(GLEN_OWN_ADDRESS_ATTR, addressText);
        // Three streets run long on a phone: balance the two lines rather
        // than leave "Road" alone on the second.
        addressSpan.style.textWrap = "balance";
      }
      span.appendChild(addressSpan);
    });
  }
  /* =========================================================================
     CAMPUS MAP HOVER PREVIEW
     -------------------------------------------------------------------------
     Hovering a campus card's map button on desktop opens a floating popover
     with an interactive Google Map (Maps Embed API, place mode) pinned to
     that campus's street address. Google geocodes the query itself and drops
     a clickable pin — clicking it opens the place card with photos/reviews
     and a link out to full Google Maps, and the embed pans/zooms natively.

     The button is the hover target, not the card. Hovering anywhere on the
     card meant sweeping the grid to read the labels flung the popover from
     option to option, and it covered the campuses next to the one under the
     cursor (Yatta, 7 Sep 2026).

     Which options qualify is decided from the label, so campus changes in the
     HubSpot form editor need no code here: a bracketed address means a map,
     "(Coming Soon)" / "(Live & Recorded)" and bracketless labels (Adelaide)
     mean none, and the ONLINE structured code is excluded outright. An
     address containing " or " (Glen Waverley runs two premises) renders one
     tab per address, labelled Campus 1 / Campus 2. "(Address TBA)" opens a
     plain map of the suburb — no pin, no place card, just Google's own
     "Open in Maps" corner button (Amrit, 4 Sep 2026).

     Nothing loads until the first hover — no Google request ever leaves the
     page for visitors who never hover a campus. Loaded iframes stay in the
     popover (display-toggled, never reparented — reparenting reloads an
     iframe) so a repeat hover is instant. The iframe is cross-origin, so the
     only failure signal available is the load event never firing; when that
     happens the popover closes itself and the campus code is parked in
     localStorage for 24 hours so the visitor isn't shown a spinner that
     never resolves on every pass of the grid (Amrit, 1 Sep 2026).
  ========================================================================= */
  // Browser key, restricted to the Maps Embed API and this site's referrers
  // (www/apex contoureducation.com.au + contour-staging.webflow.io) in GCP
  // project hubspot-signup-form. Shipping it in page JS is the intended use;
  // the referrer lock is the protection.
  var CAMPUS_MAP_EMBED_KEY = "AIzaSyB5EGt7mRhhl_-4S3Iu-Cua5tps6Tbb6So";
  var CAMPUS_MAP_NON_ADDRESS = /coming\s+soon|live\s*&\s*recorded/i;
  // "(Address TBA)" is a real campus with no premises yet. Sent through the
  // place search it geocoded to whichever Contour listing Google liked
  // best — Epping VIC and NSW both landed on Glen Waverley, Indooroopilly
  // and Parramatta on Bentleigh, Brisbane CBD on Melbourne CBD, and adding
  // the state made it pick competitors' tutoring centres instead. So these
  // show the suburb, with no pin and no place card (Amrit, 4 Sep 2026).
  var CAMPUS_MAP_ADDRESS_PENDING = /\baddress\s+(tba|tbc|to\s+be\s+(announced|confirmed))\b|^\s*tb[ac]\s*$/i;
  // Suburb centres for the pending-address campuses, keyed by campus code.
  // The Embed API's view mode (plain map, nothing overlaid) wants a lat/lng
  // and the browser key can't call the Geocoding API, so they are fixed here
  // (OpenStreetMap suburb boundaries, 4 Sep 2026). A pending campus with no
  // entry falls back to a place search on "Suburb, State, Country" — still
  // the right area, only with Google's own suburb card in the corner.
  var CAMPUS_MAP_AREA_CENTERS = {
    EPNG: "-37.6391,145.0266",
    BNEC: "-27.4703,153.0258",
    INDR: "-27.5066,152.9823",
    PARA: "-33.8140,151.0027",
    HRST: "-33.9607,151.1004",
    EPNW: "-33.7719,151.0745"
  };
  var CAMPUS_MAP_AREA_ZOOM = 13;
  // The popover opens as good as immediately — the tiny delay only filters
  // out a cursor passing straight through the button on its way elsewhere.
  // The map's own loading state lives inside the popover (spinner over the
  // body), so there is nothing to wait for before showing it (Amrit, 2 Sep
  // 2026). Nudged up from 100ms when the hover target shrank from the whole
  // card to the button: reaching a button is deliberate, so a longer filter
  // costs nothing (Amrit, 8 Sep 2026).
  var CAMPUS_MAP_OPEN_DELAY_MS = 180;
  var CAMPUS_MAP_CLOSE_DELAY_MS = 150;
  var CAMPUS_MAP_LOAD_TIMEOUT_MS = 8000;
  var CAMPUS_MAP_SUPPRESS_KEY = "contour_form1_campus_map_unavailable";
  var CAMPUS_MAP_SUPPRESS_TTL_MS = 24 * 60 * 60 * 1000;
  // Structured campus values carry a country code; the geocode query wants a
  // country name. Unknown codes pass through as-is rather than guessing.
  var CAMPUS_MAP_COUNTRY_NAMES = {
    AU: "Australia",
    NZ: "New Zealand",
    UK: "United Kingdom",
    GB: "United Kingdom"
  };
  var campusMapPopover = null;
  var campusMapTitleEl = null;
  var campusMapTabsEl = null;
  var campusMapFrameHost = null;
  var campusMapSpinnerEl = null;
  var campusMapFrames = {};
  var campusMapActiveWrap = null;
  var campusMapActiveInfo = null;
  var campusMapActiveKey = null;
  var campusMapPendingWrap = null;
  var campusMapOpenTimer = null;
  var campusMapCloseTimer = null;
  var campusMapLoadTimer = null;
  // Where the cursor entered the card — the popover corners itself here.
  var campusMapPointerX = 0;
  var campusMapPointerY = 0;
  // Popover offset from its card at open time, so scrolling keeps them glued.
  var campusMapAnchorDX = 0;
  var campusMapAnchorDY = 0;
  function campusMapOnDesktop() {
    return !!(window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches && window.matchMedia("(min-width: 768px)").matches);
  }
  // Same private-mode trap as draftStorage(): accessing localStorage can
  // throw, so probe inside try/catch rather than feature-sniffing.
  function campusMapStorage() {
    try {
      var store = window.localStorage;
      var probe = CAMPUS_MAP_SUPPRESS_KEY + "__probe";
      store.setItem(probe, "1");
      store.removeItem(probe);
      return store;
    } catch (err) {
      return null;
    }
  }
  function readCampusMapSuppressions(store) {
    try {
      var parsed = JSON.parse(store.getItem(CAMPUS_MAP_SUPPRESS_KEY));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (err) {
      return {};
    }
  }
  function campusMapSuppressed(code) {
    if (!code) return false;
    var store = campusMapStorage();
    if (!store) return false;
    var until = readCampusMapSuppressions(store)[code];
    return typeof until === "number" && until > Date.now();
  }
  function suppressCampusMap(code) {
    if (!code) return;
    var store = campusMapStorage();
    if (!store) return;
    var map = readCampusMapSuppressions(store);
    var now = Date.now();
    Object.keys(map).forEach(function (key) {
      if (typeof map[key] !== "number" || map[key] <= now) delete map[key];
    });
    map[code] = now + CAMPUS_MAP_SUPPRESS_TTL_MS;
    try {
      store.setItem(CAMPUS_MAP_SUPPRESS_KEY, JSON.stringify(map));
    } catch (err) {
      /* quota — the in-page close already happened, the flag is best-effort */
    }
  }
  // Decides whether an option gets a map and extracts what the map needs.
  // Reads the spans enhanceCampusLabels() produced (the raw label loses its
  // brackets in that split), falling back to the unenhanced "Name (Address)"
  // text so this doesn't depend on call order after a HubSpot re-render.
  function campusMapInfo(inputEl) {
    var wrap = optionWrapper(inputEl);
    if (!wrap) return null;
    var name = null;
    var addressText = null;
    var nameSpan = wrap.querySelector(".contour-campus-name");
    var addressSpan = wrap.querySelector(".contour-campus-address");
    if (nameSpan && addressSpan) {
      name = nameSpan.textContent.trim();
      addressText = addressSpan.textContent.trim();
    } else {
      var match = optionLabelText(inputEl).match(/^(.*?)\s*\(([^)]+)\)\s*$/);
      if (!match) return null;
      name = match[1].trim();
      addressText = match[2].trim();
    }
    if (!name || !addressText || CAMPUS_MAP_NON_ADDRESS.test(addressText)) return null;
    var classification = getCampusClassification(inputEl);
    if (!classification || classification.code === "ONLINE") return null;
    var pending = CAMPUS_MAP_ADDRESS_PENDING.test(addressText);
    // "Level 1/75-77 Railway Parade or Level 1/6-10 Kingsway" — two premises
    // share one campus; each address gets its own tab in the popover. A
    // pending address is not a premises, so it contributes none.
    // The Glen Waverley card's map shows each Glen premises once, from each
    // Glen option's own label (one label may name two: "... or ...").
    var glenAddresses = inputEl === glenPrimaryCampusOption() ? glenCampusOptions().map(campusOwnAddress).join(" or ") : null;
    var addresses = glenAddresses !== null ? glenAddresses.split(/\s+or\s+/i).map(function (part) {
      return part.trim();
    }).filter(function (part, i, all) {
      return part && all.indexOf(part) === i;
    }) : pending ? [] : addressText.split(/\s+or\s+/i).map(function (part) {
      return part.trim();
    }).filter(Boolean);
    if (!pending && !addresses.length) return null;
    return {
      code: classification.code || name,
      name: name,
      addresses: addresses,
      pending: pending,
      state: classification.state,
      country: classification.country
    };
  }
  function buildCampusMapSrc(info, index) {
    var base = "https://www.google.com/maps/embed/v1/";
    if (info.pending) {
      // View mode is the plain map: no pin, no place card, only Google's own
      // "Open in Maps" corner button — which is the whole of what a campus
      // without an address has to offer.
      var center = CAMPUS_MAP_AREA_CENTERS[info.code];
      if (center) {
        return base + "view?key=" + CAMPUS_MAP_EMBED_KEY + "&center=" + center + "&zoom=" + CAMPUS_MAP_AREA_ZOOM;
      }
      // "Epping, VIC, Australia" — the suburb as a geocodable phrase.
      var area = [info.name];
      if (info.state) area.push(info.state);
      if (info.country && info.country !== "ALL") {
        area.push(CAMPUS_MAP_COUNTRY_NAMES[info.country] || info.country);
      }
      return base + "place?key=" + CAMPUS_MAP_EMBED_KEY + "&q=" + encodeURIComponent(area.join(", ")) + "&zoom=" + CAMPUS_MAP_AREA_ZOOM;
    }
    // "Contour Education" first so Google resolves our own place listing
    // (pin click then shows the business card, not a bare street address).
    // The state sits between address and country so two suburbs sharing a
    // name (Epping VIC / Epping NSW) can't trade places.
    var parts = ["Contour Education", info.name, info.addresses[index]];
    if (info.state) parts.push(info.state);
    if (info.country && info.country !== "ALL") {
      parts.push(CAMPUS_MAP_COUNTRY_NAMES[info.country] || info.country);
    }
    return base + "place?key=" + CAMPUS_MAP_EMBED_KEY + "&q=" + encodeURIComponent(parts.join(", ")) + "&zoom=17";
  }
  function injectCampusMapStyles() {
    if (document.getElementById("contour-campus-map-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-campus-map-styles";
    style.textContent =
      // A fixed 480x380. It used to scale down with the viewport (44vw wide,
      // 45vh tall, floors of 220px), and the map quietly lost its place
      // card: Google's embed collapses the card into a bare "Open in Maps"
      // button under about 400px wide or 300px tall, and truncates the
      // street address to one line under about 360px tall — so on a laptop
      // window the addressed campuses read exactly like the unaddressed
      // ones. Under 768px wide the popover doesn't render at all, and above
      // it 480x380 always fits (Amrit, 4 Sep 2026).
      ".contour-campus-map-popover { position: fixed; z-index: 2147483000; width: 480px; background: #fff; border: 1px solid rgba(12, 49, 102, 0.10); border-radius: 14px; box-shadow: 0 16px 40px rgba(12, 49, 102, 0.18), 0 2px 8px rgba(12, 49, 102, 0.10); overflow: hidden; opacity: 0; visibility: hidden; transform: translateY(4px); pointer-events: none; transition: opacity 0.18s ease, transform 0.18s ease, visibility 0s linear 0.18s; }" +
      ".contour-campus-map-popover--open { opacity: 1; visibility: visible; transform: none; pointer-events: auto; transition-delay: 0s; }" +
      // The map button is the whole hover target. Webflow owns the page
      // stylesheet, so the positioning context it hangs off has to be
      // established here alongside the button itself.
      ".hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display { position: relative; }" +
      // Nothing is reserved in the layout, which is the whole point. An
      // earlier build cut a 46px strip out of the label's text block and
      // broke Glen Waverley: its address wants 340.5px of the 399px the
      // card offers, so it has 58.5px of slack where every other campus has
      // 190px or more, and it dropped to two lines. Even 30px only survived
      // at the form's width cap. Overlaying costs no width at any viewport,
      // so no card can be re-wrapped by this feature (Amrit, 8 Sep 2026).
      //
      // Inset 3px on three sides so the rounded button stays inside the
      // card's own corner radius, which belongs to Webflow and can change
      // without this script hearing about it.
      ".contour-campus-map-pin { --contour-campus-card-bg: #FFF9F1; position: absolute; top: 3px; right: 3px; bottom: 3px; width: 66px; box-sizing: border-box; display: flex; align-items: center; justify-content: flex-end; padding-right: 12px; border-radius: 8px; color: #007AFF; opacity: 0; transition: opacity 0.18s ease; pointer-events: none; }" +
      // The scrim runs 28px further left than the button so a long address
      // dissolves into the card just before it reaches the glyph, instead of
      // colliding with it — Glen Waverley's "Kingsway" was still legible
      // straight through the icon (Amrit, 8 Sep 2026). Held as tight as it
      // can be: it started at 56px and lost half of that to keep more of the
      // address readable, and it reaches the card's own colour at 55%, so the
      // glyph still sits on flat ground.
      //
      // pointer-events off: the scrim is paint, not target. Left hoverable it
      // would open the map from halfway across the address line.
      ".contour-campus-map-pin::before { content: \"\"; position: absolute; top: 0; right: 0; bottom: 0; left: -28px; border-radius: inherit; pointer-events: none; background: linear-gradient(to right, transparent, var(--contour-campus-card-bg) 55%, var(--contour-campus-card-bg)); }" +
      // Only the glyph hit-tests. The box around it is as tall as the card
      // and 66px wide because that is what the scrim needs to cover, and
      // while it was the target the map opened from anywhere in that strip —
      // above the glyph, below it, or well to its left (Amrit, 8 Sep 2026).
      // Hovering the glyph still puts the box in :hover, since :hover applies
      // up the ancestor chain of whatever was hit, so the rules below keep
      // working off .contour-campus-map-pin:hover.
      ".contour-campus-map-pin__glyph { position: relative; display: flex; align-items: center; justify-content: center; width: 34px; height: 34px; border-radius: 10px; cursor: pointer; pointer-events: auto; transition: background-color 0.15s ease, transform 0.15s ease; }" +
      ".contour-campus-map-pin svg { display: block; width: 24px; height: 24px; }" +
      // Invisible until the pointer reaches the card, so the grid at rest is
      // just the campus names. The active class keeps it lit while its own
      // popover is open — walking the grace gap into the map used to make the
      // button vanish, leaving nothing pointing at what opened it.
      ".hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:hover .contour-campus-map-pin, .contour-campus-map-pin:hover, .contour-campus-map-pin--active { opacity: 1; }" +
      // Two stages, so arriving at the card and arriving at the button are
      // told apart: revealing shows the bare glyph, and landing on it (or
      // holding the popover open from it) forms the box underneath. At rest
      // a tinted box plus a glyph was two shapes announcing one action; the
      // box only earns its place as hover feedback (Amrit, 8 Sep 2026).
      //
      // The active stage doubles its own class so it outranks nothing by
      // accident and stays predictable against the selected-card rules below.
      ".hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display .contour-campus-map-pin:hover .contour-campus-map-pin__glyph, .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display .contour-campus-map-pin.contour-campus-map-pin--active .contour-campus-map-pin__glyph { background: rgba(0, 122, 255, 0.12); }" +
      "@media (prefers-reduced-motion: no-preference) { .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display .contour-campus-map-pin:hover .contour-campus-map-pin__glyph, .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display .contour-campus-map-pin.contour-campus-map-pin--active .contour-campus-map-pin__glyph { transform: scale(1.06); } }" +
      // On the selected card the navy-on-cream pair would sink into the
      // #005FCC fill, so it flips to white on white washes — and the scrim
      // has to fade to that fill instead of the cream.
      ".hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) .contour-campus-map-pin { --contour-campus-card-bg: #005FCC; color: #FFFFFF; }" +
      ".hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) .contour-campus-map-pin:hover .contour-campus-map-pin__glyph, .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) .contour-campus-map-pin.contour-campus-map-pin--active .contour-campus-map-pin__glyph { background: rgba(255, 255, 255, 0.28); }" +
      "@media (prefers-reduced-motion: reduce) { .contour-campus-map-pin, .contour-campus-map-pin__glyph { transition: none; } }" +
      // Header wears the section-header navy — tried the selected-card
      // #005FCC and went back; the navy is the form's header theme
      // (Amrit, 2 Sep 2026).
      ".contour-campus-map-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 16px; background: #0C3166; }" +
      ".contour-campus-map-title { font-weight: 700; font-size: 15px; color: #FFFFFF; }" +
      ".contour-campus-map-tabs { display: flex; gap: 6px; }" +
      ".contour-campus-map-tab { font: inherit; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; padding: 4px 12px; border-radius: 999px; border: 0; background: #FFFFFF; color: #0C3166; cursor: pointer; }" +
      // Selected premise pill takes the brand lime (submit-button pair).
      ".contour-campus-map-tab--active { background: #D7FC3D; color: #0C3166; }" +
      ".contour-campus-map-body { position: relative; height: 380px; background: #f5f5f3; }" +
      ".contour-campus-map-body iframe { display: none; width: 100%; height: 100%; border: 0; }" +
      ".contour-campus-map-body iframe.contour-campus-map-frame--active { display: block; }" +
      ".contour-campus-map-loader { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: #f5f5f3; font-size: 13px; color: rgba(26, 29, 33, 0.65); }" +
      ".contour-campus-map-loader[hidden] { display: none; }" +
      ".contour-campus-map-loader::before { content: \"\"; width: 26px; height: 26px; border-radius: 50%; border: 3px solid rgba(0, 95, 204, 0.2); border-top-color: #005FCC; animation: contour-campus-map-spin 0.8s linear infinite; }" +
      "@keyframes contour-campus-map-spin { to { transform: rotate(360deg); } }" +
      "@media (prefers-reduced-motion: reduce) { .contour-campus-map-loader::before { animation: none; } }" +
      // Belt and braces alongside the matchMedia gate: never on touch/narrow.
      "@media (hover: none), (pointer: coarse), (max-width: 767px) { .contour-campus-map-popover, .contour-campus-map-pin { display: none !important; } }";
    document.head.appendChild(style);
  }
  function ensureCampusMapPopover() {
    if (campusMapPopover) return campusMapPopover;
    injectCampusMapStyles();
    var pop = document.createElement("div");
    pop.className = "contour-campus-map-popover";
    // Purely a visual companion — the address is already in the option label,
    // so assistive tech loses nothing by never hearing about the popover.
    pop.setAttribute("aria-hidden", "true");
    var header = document.createElement("div");
    header.className = "contour-campus-map-header";
    campusMapTitleEl = document.createElement("span");
    campusMapTitleEl.className = "contour-campus-map-title";
    header.appendChild(campusMapTitleEl);
    campusMapTabsEl = document.createElement("div");
    campusMapTabsEl.className = "contour-campus-map-tabs";
    header.appendChild(campusMapTabsEl);
    pop.appendChild(header);
    var body = document.createElement("div");
    body.className = "contour-campus-map-body";
    campusMapFrameHost = body;
    campusMapSpinnerEl = document.createElement("div");
    campusMapSpinnerEl.className = "contour-campus-map-loader";
    campusMapSpinnerEl.textContent = "Loading map…";
    campusMapSpinnerEl.hidden = true;
    body.appendChild(campusMapSpinnerEl);
    pop.appendChild(body);
    // The grace gap between card and popover is walkable: entering the
    // popover cancels the pending close so the map can be zoomed and panned.
    pop.addEventListener("mouseenter", function () {
      if (campusMapCloseTimer) {
        clearTimeout(campusMapCloseTimer);
        campusMapCloseTimer = null;
      }
    });
    pop.addEventListener("mouseleave", scheduleCampusMapClose);
    document.body.appendChild(pop);
    campusMapPopover = pop;
    return pop;
  }
  function positionCampusMapPopover() {
    if (!campusMapPopover || !campusMapActiveWrap) return;
    if (!document.body.contains(campusMapActiveWrap)) {
      // HubSpot re-rendered the field out from under the open popover.
      closeCampusMap();
      return;
    }
    var rect = campusMapActiveWrap.getBoundingClientRect();
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var popW = campusMapPopover.offsetWidth;
    var popH = campusMapPopover.offsetHeight;
    var gap = 14;
    // The popover corners itself at the point the cursor entered the card,
    // growing into whichever quadrant of the viewport has the room: cursor
    // on the left half grows rightward, bottom half grows upward, and so on.
    // The clamps pull it back on screen at the viewport edges.
    var x = campusMapPointerX;
    var y = campusMapPointerY;
    var left = x <= vw / 2 ? x + gap : x - gap - popW;
    left = Math.max(8, Math.min(left, vw - popW - 8));
    var top = y <= vh / 2 ? y + gap : y - gap - popH;
    top = Math.max(8, Math.min(top, vh - popH - 8));
    campusMapPopover.style.left = Math.round(left) + "px";
    campusMapPopover.style.top = Math.round(top) + "px";
    campusMapAnchorDX = left - rect.left;
    campusMapAnchorDY = top - rect.top;
  }
  // The popover is position: fixed but belongs to its card — when the page
  // scrolls under it, re-derive left/top from the card's fresh rect and the
  // offset captured at open so the two travel together.
  function followCampusMapAnchor() {
    if (!campusMapPopover || !campusMapActiveWrap) return;
    if (!document.body.contains(campusMapActiveWrap)) {
      closeCampusMap();
      return;
    }
    var rect = campusMapActiveWrap.getBoundingClientRect();
    campusMapPopover.style.left = Math.round(rect.left + campusMapAnchorDX) + "px";
    campusMapPopover.style.top = Math.round(rect.top + campusMapAnchorDY) + "px";
  }
  function showCampusMapSpinner(show) {
    if (campusMapSpinnerEl) campusMapSpinnerEl.hidden = !show;
  }
  function clearCampusMapLoadTimer() {
    if (campusMapLoadTimer) {
      clearTimeout(campusMapLoadTimer);
      campusMapLoadTimer = null;
    }
  }
  function selectCampusMapTab(index) {
    var info = campusMapActiveInfo;
    if (!info) return;
    var key = info.code + ":" + index;
    campusMapActiveKey = key;
    var frames = campusMapFrameHost.querySelectorAll("iframe");
    for (var i = 0; i < frames.length; i++) {
      frames[i].classList.remove("contour-campus-map-frame--active");
    }
    var tabs = campusMapTabsEl.children;
    for (var t = 0; t < tabs.length; t++) {
      tabs[t].classList.toggle("contour-campus-map-tab--active", t === index);
    }
    var entry = campusMapFrames[key];
    if (!entry) {
      var iframe = document.createElement("iframe");
      iframe.setAttribute("title", info.pending ? "Map of " + info.name : "Map of Contour Education " + info.name);
      iframe.setAttribute("allowfullscreen", "");
      iframe.src = buildCampusMapSrc(info, index);
      entry = campusMapFrames[key] = {
        iframe: iframe,
        loaded: false
      };
      iframe.addEventListener("load", function () {
        entry.loaded = true;
        if (campusMapActiveKey === key) {
          clearCampusMapLoadTimer();
          showCampusMapSpinner(false);
        }
      });
      campusMapFrameHost.appendChild(iframe);
    }
    entry.iframe.classList.add("contour-campus-map-frame--active");
    clearCampusMapLoadTimer();
    showCampusMapSpinner(!entry.loaded);
    if (!entry.loaded) {
      campusMapLoadTimer = setTimeout(function () {
        campusMapLoadTimer = null;
        if (entry.loaded || campusMapActiveKey !== key) return;
        // The embed never announced itself — treat the campus as unmappable
        // for a day and stop showing a spinner that won't resolve. The dead
        // iframe goes too so the next attempt after the flag lapses is fresh.
        suppressCampusMap(info.code);
        delete campusMapFrames[key];
        if (entry.iframe.parentNode) entry.iframe.parentNode.removeChild(entry.iframe);
        closeCampusMap();
      }, CAMPUS_MAP_LOAD_TIMEOUT_MS);
    }
  }
  function renderCampusMapTabs(info) {
    campusMapTabsEl.textContent = "";
    if (info.addresses.length < 2) {
      campusMapTabsEl.style.display = "none";
      return;
    }
    campusMapTabsEl.style.removeProperty("display");
    info.addresses.forEach(function (_, index) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "contour-campus-map-tab";
      btn.textContent = "Campus " + (index + 1);
      btn.addEventListener("click", function () {
        selectCampusMapTab(index);
      });
      campusMapTabsEl.appendChild(btn);
    });
  }
  // A filled map card with a road across it and a pin in the corner, from
  // SVG Repo (Amrit found it, 8 Sep 2026). Stripped of that site's wrapper
  // groups and its hardcoded #000000 so the fills follow currentColor.
  //
  // LICENCE: SVG Repo mixes per-icon terms and some of its icons require
  // attribution. Confirm this one's licence before release. If it turns out
  // to be attribution-bound it has to go, the same way Flaticon's original
  // and Font Awesome's map-location-dot did — a signup form is not the place
  // to carry an icon credit. The shape is simple enough to redraw in-house
  // if so: a rounded square, a diagonal, and a pin with an aperture.
  //
  // Chosen because it is the only candidate that survives 24px, which is the
  // only size that matters here and the thing that decided every earlier
  // round. Judge any replacement the same way: render at 24px with
  // device_scale_factor 1 and magnify the raster, never eyeball it at 56px.
  // What that test rejected: line-art versions of this same subject turn to
  // mud at 1.5 stroke; a hand-drawn map-plus-teardrop was tuned at 58px and
  // smeared into a blob, its tapered tail reading as a long V against the
  // map fold and its 1.2-unit gap landing under one physical pixel; Remix's
  // road-map-fill holds up but its map wings sit heavy. Material Symbols was
  // exhausted first and has no pin-on-a-map at all: location_on and map are
  // clean but generic, pin_road is two marks, distance is the
  // measure-between-two-points glyph and reads as a halo, map_search says
  // "search a map".
  //
  // Shipped as paths rather than an icon font or a CDN call: no icon font
  // carries this glyph, and a font request that is slow or blocked would
  // leave the button empty with nothing to fall back to. Drawn in
  // currentColor so the button's own rules pick the colour: OG Blue #007AFF
  // on the cream card, white on the selected one. That is the brand blue, as
  // used by the prefill banner's badge and the blue subject chips. Three
  // other blues were tried and dropped first (Amrit, 9 Sep 2026): navy
  // #0C3166 is the campus name's exact colour, so the icon read as a peer of
  // the heading rather than a control; #005FCC is this file's own medium blue
  // for a picked campus card; #0540F2 is the focus-ring and link blue, close
  // but not the brand one. Separating the icon from the heading by hue does
  // the job that muting it was reaching for, without looking tentative on a
  // control that is hidden until you approach it.
  var CAMPUS_MAP_PIN_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
    '<path d="M9.14844 7.48828C8.58844 7.48828 8.14844 7.93828 8.14844 8.48828C8.14844 9.03828 8.59844 9.48828 9.14844 9.48828C9.69844 9.48828 10.1484 9.03828 10.1484 8.48828C10.1484 7.93828 9.69844 7.48828 9.14844 7.48828Z" fill="currentColor"/>' +
    '<path d="M21.46 5.04C20.62 3.09 18.77 2 16.19 2H7.81C4.6 2 2 4.6 2 7.81V16.19C2 18.77 3.09 20.62 5.04 21.46C5.23 21.54 5.45 21.49 5.59 21.35L21.35 5.59C21.5 5.44 21.55 5.22 21.46 5.04ZM10.53 12.24C10.14 12.62 9.63 12.8 9.12 12.8C8.61 12.8 8.1 12.61 7.71 12.24C6.69 11.28 5.57 9.75 6 7.93C6.38 6.28 7.84 5.54 9.12 5.54C10.4 5.54 11.86 6.28 12.24 7.94C12.66 9.75 11.54 11.28 10.53 12.24Z" fill="currentColor"/>' +
    '<path d="M19.4689 20.5295C19.6889 20.7495 19.6589 21.1095 19.3889 21.2595C18.5089 21.7495 17.4389 21.9995 16.1889 21.9995H7.80892C7.51892 21.9995 7.39892 21.6595 7.59892 21.4595L13.6389 15.4195C13.8389 15.2195 14.1489 15.2195 14.3489 15.4195L19.4689 20.5295Z" fill="currentColor"/>' +
    '<path d="M22.0017 7.80892V16.1889C22.0017 17.4389 21.7517 18.5189 21.2617 19.3889C21.1117 19.6589 20.7517 19.6789 20.5317 19.4689L15.4117 14.3489C15.2117 14.1489 15.2117 13.8389 15.4117 13.6389L21.4517 7.59892C21.6617 7.39892 22.0017 7.51892 22.0017 7.80892Z" fill="currentColor"/>' +
    '</svg>';
  // One map button per mappable campus, overlaying the card's right edge and
  // revealed only while the pointer is on that card. On the card's vertical
  // centre line, so it shares the label's axis rather than introducing one.
  //
  // Three earlier placements are worth not repeating (all Amrit, 8 Sep 2026).
  // Inline after the campus name, the icon fought the text baseline and the
  // two-line label's height and read as punctuation. Floated in the top-right
  // corner, it hung off an axis of its own while the label stayed centred, and
  // eight tinted dots turned the grid noisy. As a full-height strip with a
  // hairline divider it looked like a control at last, but it had to take
  // 46px out of the label to sit beside the text, and that broke the one card
  // with no width to give — see the note in injectCampusMapStyles(). Revealing
  // it on hover instead costs no layout at all and leaves the resting grid as
  // just the campus names.
  //
  // campusMapInfo() is the same gate the popover uses, so "(Coming Soon)",
  // "(Live & Recorded)", bracketless labels (Adelaide) and the ONLINE code
  // get no button and no map.
  function injectCampusMapPins() {
    injectCampusMapStyles();
    qAll(FIELD_SELECTORS.campus).forEach(function (opt) {
      var wrap = optionWrapper(opt);
      if (!wrap || wrap.querySelector(".contour-campus-map-pin")) return;
      if (!campusMapInfo(opt)) return;
      // The label is the visible card, so the button anchors to that rather
      // than the li — the li carries the grid gap, the label the rounded box.
      var host = wrap.querySelector("label.hs-form-checkbox-display") || wrap.querySelector("label") || wrap;
      var pin = document.createElement("span");
      pin.className = "contour-campus-map-pin";
      // Decorative: the address it points at is already read out in the label.
      pin.setAttribute("aria-hidden", "true");
      // The hover wash lives on this inner pill rather than the button, so it
      // never has to guess the card's corner radius to avoid spilling past it.
      var glyph = document.createElement("span");
      glyph.className = "contour-campus-map-pin__glyph";
      // On the glyph, not the box: the box does not hit-test, so a title
      // there would never surface.
      glyph.title = "See this campus on the map";
      glyph.innerHTML = CAMPUS_MAP_PIN_SVG;
      pin.appendChild(glyph);
      host.appendChild(pin);
    });
  }
  // The button is revealed by hovering its card, so walking the grace gap
  // into the popover used to make it vanish — the map stayed up with nothing
  // left pointing at what opened it. This keeps it lit, at its deeper stage,
  // for as long as its own popover is open (Amrit, 8 Sep 2026).
  function setCampusMapPinActive(wrap, active) {
    if (!wrap || !wrap.querySelector) return;
    var pin = wrap.querySelector(".contour-campus-map-pin");
    if (!pin) return;
    if (active) pin.classList.add("contour-campus-map-pin--active");
    else pin.classList.remove("contour-campus-map-pin--active");
  }
  function openCampusMap(wrap, info) {
    ensureCampusMapPopover();
    // Swapping straight from another campus leaves that button lit otherwise.
    if (campusMapActiveWrap && campusMapActiveWrap !== wrap) setCampusMapPinActive(campusMapActiveWrap, false);
    // A close queued by leaving the previous card must not fire after this
    // popover re-opens for the new one — the swap already did the closing.
    if (campusMapCloseTimer) {
      clearTimeout(campusMapCloseTimer);
      campusMapCloseTimer = null;
    }
    clearCampusMapLoadTimer();
    campusMapActiveWrap = wrap;
    setCampusMapPinActive(wrap, true);
    campusMapActiveInfo = info;
    // "Glen Waverley Campus", not the bare suburb — unless a future option
    // is already named with it.
    campusMapTitleEl.textContent = /campus\s*$/i.test(info.name) ? info.name : info.name + " Campus";
    renderCampusMapTabs(info);
    selectCampusMapTab(0);
    campusMapPopover.classList.add("contour-campus-map-popover--open");
    positionCampusMapPopover();
  }
  function cancelCampusMapPending() {
    if (campusMapOpenTimer) {
      clearTimeout(campusMapOpenTimer);
      campusMapOpenTimer = null;
    }
    campusMapPendingWrap = null;
  }
  // Closes the open popover and nothing else. A pending open for another
  // card must survive this — the close timer from leaving card A fires while
  // card B's open is queued, and cancelling B's timer here is exactly the
  // "hover stops registering when I move between campuses" bug.
  function closeCampusMap() {
    if (campusMapCloseTimer) {
      clearTimeout(campusMapCloseTimer);
      campusMapCloseTimer = null;
    }
    clearCampusMapLoadTimer();
    setCampusMapPinActive(campusMapActiveWrap, false);
    campusMapActiveWrap = null;
    campusMapActiveInfo = null;
    campusMapActiveKey = null;
    if (campusMapPopover) {
      campusMapPopover.classList.remove("contour-campus-map-popover--open");
      showCampusMapSpinner(false);
    }
  }
  function scheduleCampusMapClose() {
    if (campusMapCloseTimer) clearTimeout(campusMapCloseTimer);
    campusMapCloseTimer = setTimeout(closeCampusMap, CAMPUS_MAP_CLOSE_DELAY_MS);
  }
  function initCampusMapHover() {
    if (!featureEnabled("campusMapHover")) return;
    if (!window.matchMedia || !document.body) return;
    injectCampusMapPins();
    // Delegated on the form root (mouseover bubbles, mouseenter doesn't) so
    // the wiring survives HubSpot re-rendering the campus field's DOM.
    formRoot.addEventListener("mouseover", function (e) {
      if (!campusMapOnDesktop()) return;
      var target = e.target;
      if (!target || !target.closest) return;
      var pin = target.closest(".contour-campus-map-pin");
      if (!pin) return;
      var wrap = pin.closest("li");
      if (!wrap) return;
      var input = wrap.querySelector(FIELD_SELECTORS.campus);
      if (!input) return;
      if (wrap === campusMapActiveWrap) {
        if (campusMapCloseTimer) {
          clearTimeout(campusMapCloseTimer);
          campusMapCloseTimer = null;
        }
        return;
      }
      if (campusMapPendingWrap === wrap) return;
      var info = campusMapInfo(input);
      if (!info || campusMapSuppressed(info.code)) return;
      cancelCampusMapPending();
      campusMapPendingWrap = wrap;
      campusMapPointerX = e.clientX;
      campusMapPointerY = e.clientY;
      campusMapOpenTimer = setTimeout(function () {
        campusMapOpenTimer = null;
        campusMapPendingWrap = null;
        openCampusMap(wrap, info);
      }, CAMPUS_MAP_OPEN_DELAY_MS);
    });
    formRoot.addEventListener("mouseout", function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var pin = target.closest(".contour-campus-map-pin");
      if (!pin) return;
      var wrap = pin.closest("li");
      if (!wrap) return;
      var to = e.relatedTarget;
      // Crossing between the button's own children is not a leave.
      if (to && pin.contains(to)) return;
      if (campusMapPendingWrap === wrap) cancelCampusMapPending();
      if (campusMapActiveWrap === wrap) {
        if (to && campusMapPopover && campusMapPopover.contains(to)) return;
        scheduleCampusMapClose();
      }
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (campusMapActiveWrap || campusMapPendingWrap) {
        cancelCampusMapPending();
        closeCampusMap();
      }
    });
    // Fixed positioning drifts off its card when the page scrolls under an
    // open popover; capture phase also catches scrolling inner containers.
    window.addEventListener("scroll", function () {
      if (campusMapActiveWrap) followCampusMapAnchor();
    }, true);
    window.addEventListener("resize", function () {
      if (!campusMapActiveWrap) return;
      if (campusMapOnDesktop()) {
        followCampusMapAnchor();
      } else {
        cancelCampusMapPending();
        closeCampusMap();
      }
    });
  }
  function injectProgramCardAccentStyles() {
    // The live page can't take stylesheet updates, so the brand-accent
    // hover/selection styling ships from JS. Accent values come from each
    // card's inline CSS variables (set in enhanceProgramInterestCards); the
    // ::before layer wipes the soft tint in slowly from the left on hover
    // and stays put while selected. Injected after the page styles, so ties
    // on specificity resolve in favour of these rules.
    if (document.getElementById("contour-program-card-accent-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-program-card-accent-styles";
    style.textContent = "" +
      // overflow stays visible so the corner badge can straddle the outline.
      // Cream, not the white it inherited from the section body: every other
      // option in the form sits on #FFF9F1 — the subject pills, the campus
      // cards, the year tiles — and the program cards were the only ones
      // reading as white cut-outs against them (Amrit, 9 Sep 2026). The
      // selected fill and the hover tint both live on ::before, which covers
      // this, so neither state changes.
      ".hs-form .contour-program-card { position: relative; background-color: #FFF9F1; }" +
      // The coverage error ("select a Med School Entry subject, or deselect
      // the program") renders in the program field's wrap, under the card
      // row, and had no margin of its own. Measured, its top sat 3px ABOVE
      // the lowest card's bottom edge — overlapping the cards, not merely
      // touching them. 12px here nets about 9px of clearance, in line with
      // the 8px the subjects list gives its own errors (Amrit, 9 Sep 2026).
      ".hs-form .contour-program-coverage-error { margin-top: 12px !important; }" +
      // Breathing room between the "Select all that apply" helper and the
      // card row (Angad) — the helper's own 8px margin was too tight.
      ".hs-form .hs-form-field ul.contour-program-card-list { margin-top: 16px; }" +
      // Card background: transparent on hover — the translucent highlighter
      // tint fades in only while the card is selected.
      ".hs-form .contour-program-card::before { content: \"\"; position: absolute; inset: 0; border-radius: inherit; background: var(--contour-card-accent-soft, transparent); opacity: 0; transition: opacity 0.5s ease; pointer-events: none; }" +
      // #005FCC rather than the navy: stacked navy cards inside a navy-banded
      // card read as one mass, and the fill is the only thing saying which
      // brand was picked. On trial — one value to put back (Amrit, 25 Aug 2026).
      ".hs-form .contour-program-card--selected::before { opacity: 1; background: #005FCC; }" +
      // The edge goes with the fill; a navy outline round a blue card was the
      // old colour still showing through.
      // The navy fill is a positioned layer, so in-flow card content needs a
      // stacking context of its own to paint above it.
      ".hs-form .contour-program-card__body { position: relative; z-index: 1; }" +
      // Hover: just the logo and the outline light up in Contour blue.
      ".hs-form .contour-program-card:hover { border-color: var(--contour-card-accent, #3478F7); }" +
      // Selected: solid navy fill with the content knocked out in white.
      // The :hover variants keep these rules ahead of the blue hover rules
      // (which otherwise win on specificity) while the cursor sits on a
      // selected card.
      // Edge and ring both follow the fill. The ring is what was actually
      // showing navy round a blue card — border-color alone never reached it.
      ".hs-form .contour-program-card--selected, .hs-form .contour-program-card--selected:hover { border-color: #005FCC; box-shadow: 0 0 0 2px #005FCC; }" +
      ".hs-form .contour-program-card--selected .contour-program-card__title { color: #FFFFFF; }" +
      ".hs-form .contour-program-card--selected .contour-program-card__description { color: rgba(255, 255, 255, 0.78); }" +
      ".hs-form .contour-program-card__title, .hs-form .contour-program-card__description { transition: color 0.3s ease; }" +
      // Badge: always green, centred SVG tick, pinned half-out on the
      // top-right corner of the outline with a white ring so it never
      // overlaps the card content.

      // Logo: Contour-blue copy stacked on the charcoal original, wiped in
      // from the left via clip-path. Filter chain recolours the charcoal SVG
      // to #3478F7 (brightness(0) first, then rotate to the blue).
      ".hs-form .contour-program-card__logo-placeholder--has-logo { position: relative; }" +
      ".hs-form .contour-program-card__logo-tint { position: absolute; top: 0; left: 0; height: 100%; width: auto; max-width: 100%; object-fit: contain; pointer-events: none; filter: brightness(0) saturate(100%) invert(42%) sepia(85%) saturate(3550%) hue-rotate(211deg) brightness(100%) contrast(94%); clip-path: inset(0 100% 0 0); transition: clip-path 0.7s ease; }" +
      ".hs-form .contour-program-card:hover .contour-program-card__logo-tint, .hs-form .contour-program-card--selected .contour-program-card__logo-tint { clip-path: inset(0 var(--contour-logo-tint-right, 0%) 0 0); }" +
      // Selected: the whole logo (suffix included) flips to white over the
      // navy, covering the charcoal original entirely.
      ".hs-form .contour-program-card--selected .contour-program-card__logo-tint, .hs-form .contour-program-card--selected:hover .contour-program-card__logo-tint { filter: brightness(0) invert(1); clip-path: inset(0 0 0 0); }" +
      ".hs-form .contour-program-card__closed-note { display: block; margin-top: 6px; font-size: 13px; font-weight: 600; color: #0C3166; }";
    document.head.appendChild(style);
  }
  function injectSubjectTileStyles() {
    if (!featureEnabled("subjectTiles")) return;
    if (document.getElementById("contour-subject-tile-styles")) return;
    // The page stylesheet flattens these to plain checkboxes with !important
    // (the old card look drowned at 70+ options). This tag is appended after
    // it, so equally-important rules here win on order — and the matrix now
    // filters the list per student, so tiles no longer mean a wall of boxes.
    var style = document.createElement("style");
    style.id = "contour-subject-tile-styles";
    var opt = ".hs-form .hs_web_form__interested_subject li.hs-form-checkbox";
    style.textContent = "" +
      // The pill keeps its own content height whatever its row neighbour
      // does; the one-level note hangs below it, outside the pill.
      opt + " { display: flex; flex-direction: column; gap: 6px; }" +
      // Unselected tiles take the page body colour like the input wells, so
      // white is left to mean "card chrome" and navy to mean "chosen"; a
      // disabled level greys out flat (Amrit, 22 Aug).
      opt + " label { position: relative; flex: 0 0 auto; display: flex !important; align-items: center !important; gap: 10px !important; width: 100% !important; box-sizing: border-box !important; min-height: 0 !important; padding: 11px 14px !important; border: 1px solid rgba(12, 49, 102, 0.16) !important; border-radius: 12px !important; background: #FFF9F1 !important; font-weight: 600 !important; color: #212121 !important; cursor: pointer !important; transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease; }" +
      opt + " label:hover { border-color: #3478F7 !important; background: #FFFFFF !important; }" +
      opt + " label:has(input:disabled) { background: #F1F0EC !important; border-color: rgba(12, 49, 102, 0.10) !important; color: #9ca3af !important; cursor: not-allowed !important; }" +
      opt + " label:has(input:disabled):hover { border-color: rgba(12, 49, 102, 0.10) !important; background: #F1F0EC !important; }" +
      opt + " label:has(input:disabled)::before { background-color: #F1F0EC; border-color: rgba(12, 49, 102, 0.18); }" +
      opt + " label > span { flex: 1 1 auto; }" +
      // The native checkbox stays in the tab order but hands its face to the
      // ::before marker drawn in its place.
      opt + ' input[type="checkbox"] { position: absolute !important; opacity: 0 !important; width: 20px !important; height: 20px !important; margin: 0 !important; left: 14px; }' +
      // Marker and tick are one element: the tick is a background SVG, so it
      // is always dead-centre in the disc at any zoom.
      opt + ' label::before { content: ""; flex: 0 0 auto; width: 20px; height: 20px; border-radius: 50%; border: 1.5px solid rgba(12, 49, 102, 0.3); background: #FFFFFF center / 0 0 no-repeat; box-sizing: border-box; transition: background-color 0.16s ease, border-color 0.16s ease; }' +
      opt + " label:has(input:checked) { background: #0C3166 !important; border-color: #0C3166 !important; }" +
      opt + ' label:has(input:checked)::before { background-color: #007AFF; background-image: url("data:image/svg+xml;charset=utf-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cpath d=\'M20 6.5L9 17.5l-5-5\' fill=\'none\' stroke=\'%23FFFFFF\' stroke-width=\'4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E"); background-size: 11px 11px; border-width: 2px; border-color: #FFFFFF; }' +
      opt + " label:has(input:checked) span { color: #FFFFFF !important; }" +
      opt + " label:has(input:focus-visible) { box-shadow: 0 0 0 3px rgba(52, 120, 247, 0.35); }" +
      // The one-level note hangs under the pill, indented past the marker.
      ".hs-form .hs_web_form__interested_subject .contour-subject-exclusion-note { margin: 0 4px 0 34px !important; font-size: 12px; }" +
      ".hs-form .hs_web_form__interested_subject .hs-error-msgs { margin-top: 8px !important; }";
    document.head.appendChild(style);
  }
  function enhanceProgramInterestCards() {
    injectProgramCardAccentStyles();
    var checkboxes = qAll(FIELD_SELECTORS.programInterest);
    var gridApplied = false;
    checkboxes.forEach(function (inputEl, index) {
      if (inputEl.closest(".contour-program-card")) return;
      var config = matchCardConfig(inputEl, index);
      var nativeWrapper = inputEl.closest("li") || inputEl.parentElement;
      var sharedParent = nativeWrapper.parentNode;
      var cardList = nativeWrapper.closest("ul");
      if (cardList) cardList.classList.add("contour-program-card-list");
      var card = document.createElement("label");
      card.className = "contour-program-card";
      if (config && config.accent) {
        card.style.setProperty("--contour-card-accent", config.accent);
        card.style.setProperty("--contour-card-accent-soft", config.accentSoft);
        card.style.setProperty("--contour-card-accent-contrast", config.accentContrast);
        if (config.logoTintRight) {
          card.style.setProperty("--contour-logo-tint-right", config.logoTintRight);
        }
      }
      // No corner tick: the navy fill with the white knockout logo already
      // says "selected", and the collapsed-section status mark is the form's
      // one remaining tick (Amrit, 22 Aug).
      var body = document.createElement("span");
      body.className = "contour-program-card__body";
      var logoPlaceholder = document.createElement("span");
      logoPlaceholder.className = "contour-program-card__logo-placeholder";
      logoPlaceholder.setAttribute("aria-hidden", "true");
      if (config && config.logoUrl) {
        logoPlaceholder.classList.add("contour-program-card__logo-placeholder--has-logo");
        var logoImg = document.createElement("img");
        logoImg.className = "contour-program-card__logo";
        logoImg.src = config.logoUrl;
        logoImg.alt = "";
        logoPlaceholder.appendChild(logoImg);
        // Navy-tinted copy of the logo, clipped to zero width until hover
        // wipes it across the charcoal original (see the injected styles).
        var logoTint = document.createElement("img");
        logoTint.className = "contour-program-card__logo-tint";
        logoTint.src = config.logoUrl;
        logoTint.alt = "";
        logoTint.setAttribute("aria-hidden", "true");
        logoPlaceholder.appendChild(logoTint);
      }
      body.appendChild(logoPlaceholder);
      var titleEl = document.createElement("span");
      titleEl.className = "contour-program-card__title";
      titleEl.textContent = config ? config.title : optionLabelText(inputEl);
      body.appendChild(titleEl);
      if (config) {
        var descEl = document.createElement("span");
        descEl.className = "contour-program-card__description";
        descEl.textContent = config.description;
        body.appendChild(descEl);
      }
      card.appendChild(body);
      card.insertBefore(inputEl, card.firstChild);
      function syncSelectedState() {
        card.classList.toggle("contour-program-card--selected", inputEl.checked);
      }
      inputEl.addEventListener("change", syncSelectedState);
      syncSelectedState();
      nativeWrapper.parentNode.replaceChild(card, nativeWrapper);
      if (!gridApplied && sharedParent) {
        enforceProgramCardGrid(sharedParent);
        gridApplied = true;
      }
    });
  }
  function enforceProgramCardGrid(ul) {
    var mq = window.matchMedia("(max-width: 700px)");
    function apply() {
      ul.style.display = "grid";
      ul.style.gap = "14px";
      ul.style.gridTemplateColumns = mq.matches ? "1fr" : "repeat(3, minmax(0, 1fr))";
    }
    apply();
    mq.addEventListener("change", apply);
    var observer = new MutationObserver(apply);
    observer.observe(ul, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }
  // The two illustrated cards stay side by side at every width (Amrit, 3 Sep):
  // stacked full-width tiles pushed "Student Details" a screen and a half down
  // the phone, so the first question ate the whole viewport. The row itself is
  // set here rather than in CSS because the page stylesheet stacks this list
  // with `flex-direction: column !important` under 767px, and an inline
  // important declaration is the one thing that outranks it whatever the
  // page CSS says. The card's inside (image size, padding, type) shrinks in
  // injectContactTypeCardStyles().
  function enforceContactTypeLayout(ul) {
    var mq = window.matchMedia("(max-width: 767px)");
    function apply() {
      // Guarded, and not for tidiness: this runs from a MutationObserver
      // watching `class`, and classList.add() writes the attribute even when
      // the token is already on it. An unguarded add re-fires the observer,
      // which calls apply() again — an unbounded callback loop that thrashes
      // layout and leaves the form wedged mid-resize. Reading first means the
      // attribute is only written when HubSpot has actually stripped it.
      if (!ul.classList.contains(CONTACT_TYPE_LIST_CLASS)) ul.classList.add(CONTACT_TYPE_LIST_CLASS);
      ul.style.display = "flex";
      ul.style.setProperty("flex-direction", "row", "important");
      ul.style.setProperty("flex-wrap", "nowrap", "important");
      ul.style.setProperty("gap", mq.matches ? "10px" : "1.25rem", "important");
    }
    apply();
    mq.addEventListener("change", apply);
    var observer = new MutationObserver(apply);
    observer.observe(ul, {
      attributes: true,
      attributeFilter: ["class"]
    });
  }
  function enforceContactTypeLayoutIfPresent() {
    var contactTypeUl = formRoot.querySelector(".hs-fieldtype-radio .input > ul.inputs-list");
    if (!contactTypeUl) return;
    injectContactTypeCardStyles();
    enforceContactTypeLayout(contactTypeUl);
  }
  /* Phone sizing for the Student / Guardian cards.
     Everything here is inside a max-width: 767px query, so the desktop card
     — 64px illustration, 1.25rem padding, 1rem label — is untouched.
     On a phone the pair shares one row, so each card is about half the form
     width. The illustration keeps its full 64px there: a half-width card at
     390px is 153px across, which leaves 133px inside the padding, so the art
     never had to shrink to fit — the room comes out of the padding and the
     label instead (Amrit, 3 Sep: the first cut dropped it to 44px and the
     line art visibly degraded). It holds 64px on every phone width, down to
     the 320px handsets where the card is 119px across. The card sizes to its
     content rather than holding a min-height, and at ~123px tall it clears
     the 44px tap target several times over.
     Selectors repeat the page stylesheet's own chain plus the list class
     added in enforceContactTypeLayout(), so these outrank the page rules
     (which are themselves !important) rather than tying with them. Scoping
     to that class keeps any future radio field on the form stacking the way
     it does today. */
  var CONTACT_TYPE_LIST_CLASS = "contour-contact-type-list";
  function injectContactTypeCardStyles() {
    if (document.getElementById("contour-contact-type-card-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-contact-type-card-styles";
    var list = ".hs-form .hs-fieldtype-radio .input > ul.inputs-list." + CONTACT_TYPE_LIST_CLASS;
    var item = list + " > li.hs-form-radio";
    var card = item + " label.hs-form-radio-display.contour-contact-type-has-illustration";
    style.textContent = "" +
      "@media screen and (max-width: 767px) {" +
      " " + list + " { flex-direction: row !important; flex-wrap: nowrap !important; gap: 10px !important; }" +
      // flex-basis 0 with min-width 0 keeps the halves equal whatever the
      // label text is — "Guardian" is the wider word.
      " " + item + " { flex: 1 1 0% !important; min-width: 0 !important; }" +
      " " + card + " { min-height: 0 !important; padding: 16px 10px 14px !important; gap: 8px !important; border-radius: 14px !important; font-size: 15px !important; }" +
      // The illustration holds its desktop size; only the chrome around it
      // gives way. width/height are declared on the img itself so the box is
      // reserved before the AVIF decodes and the pair can't jump.
      " " + card + " .contour-contact-type-illustration { width: 64px !important; height: 64px !important; flex: 0 0 auto; }" +
      "}" +
      // Narrowest handsets (320px): the card is 119px across, so 64px of art
      // plus 6px of side padding still fits — the gutters and the label give
      // way instead, and the illustration never changes size on any phone.
      "@media screen and (max-width: 360px) {" +
      " " + list + " { gap: 8px !important; }" +
      " " + card + " { padding: 14px 6px 12px !important; gap: 6px !important; font-size: 14px !important; }" +
      "}";
    document.head.appendChild(style);
  }
  var CONTACT_TYPE_ILLUSTRATIONS = [{
    match: /student/i,
    url: "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/6a66e39e97ac4cd2dff8015f_Workbook%20Outline%202.avif"
  }, {
    match: /guardian/i,
    url: "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/69af5e98ec0cb906f867e85d_Special%20events.avif"
  }];
  function matchContactTypeIllustration(labelText) {
    for (var i = 0; i < CONTACT_TYPE_ILLUSTRATIONS.length; i++) {
      if (CONTACT_TYPE_ILLUSTRATIONS[i].match.test(labelText)) return CONTACT_TYPE_ILLUSTRATIONS[i];
    }
    return null;
  }
  // With Guardian selected, the form asks for two people at once: the student
  // (their own labelled fields) and the person filling it in. "Your First Name"
  // directly under "Student First Name" reads ambiguously, so the second set is
  // relabelled "Guardian ..." (Amitav). Student flow keeps "Your ...", since
  // there is only one person then. Location stays untouched: it is the
  // student's location in both flows.
  var GUARDIAN_RELABEL_FIELDS = [
    { selector: '[name="firstname"]', your: "Your First Name", guardian: "Guardian First Name" },
    { selector: '[name="lastname"]', your: "Your Last Name", guardian: "Guardian Last Name" },
    { selector: '[name="email_2"]', your: "Your Email", guardian: "Guardian Email" },
    { selector: '[name="phone"]', your: "Your Phone number", guardian: "Guardian Phone number" }
  ];
  function isGuardianContactType() {
    var checked = qAll(FIELD_SELECTORS.contactType).filter(function (radio) {
      return radio.checked;
    })[0];
    if (!checked) return false;
    return checked.value === "Guardian" || checked.value === "Parent";
  }
  /* Every "the flow changed" listener goes through here.

     setCheckboxChecked() selects a radio by clicking it — that is how the
     default Student selection is made, and how a prefilled Guardian record
     applies — and the browser's own activation behaviour raises input and
     change events from that click with isTrusted true. A change listener
     therefore cannot tell the form selecting a radio for itself from the
     student switching flow, and a handler that stands messages down on a
     switch was standing them down a quarter of a second after page load.

     Both places that select a radio programmatically do the state work they
     need directly on the next line (updateGuardianFieldLabels()), so a
     listener registered here is only ever interested in the real thing.
     ========================================================= */
  function onContactTypeChange(handler) {
    qAll(FIELD_SELECTORS.contactType).forEach(function (radio) {
      radio.addEventListener("change", function (e) {
        if (isProgrammaticEdit()) return;
        handler(e);
      });
    });
  }
  function setLabelTextForField(selector, text) {
    var field = q(selector);
    var wrap = field ? fieldWrapper(field) : null;
    if (!wrap) return;
    var label = wrap.querySelector("label");
    if (!label) return;
    var spans = label.querySelectorAll("span");
    for (var i = 0; i < spans.length; i++) {
      if (!/hs-form-required/.test(spans[i].className)) {
        spans[i].textContent = text;
        // This write clobbers any person-group label state (visible text plus
        // hidden prefix span), so the marker saying it is applied goes too —
        // otherwise updatePersonGroups() would skip re-shortening the label.
        spans[i].removeAttribute("data-contour-label-mode");
        return;
      }
    }
    var node = label.firstChild;
    while (node && node.nodeType !== 3) node = node.nextSibling;
    if (node) node.nodeValue = text;
  }
  function updateGuardianFieldLabels() {
    var guardian = isGuardianContactType();
    GUARDIAN_RELABEL_FIELDS.forEach(function (config) {
      setLabelTextForField(config.selector, guardian ? config.guardian : config.your);
    });
    updatePersonGroups();
  }
  /* =========================================================
     PRE-FILL LINK PRESENTATION
     -----------------------------------------------------------
     A `?student_id=` link resolves to a HubSpot record, so "Are you a
     Student or a Guardian?" is answered before the page renders — and
     showing a question whose answer is already fixed invites an edit that
     would put the form out of step with the record it is mirroring. The
     radio keeps its value and its wrapper is hidden, the same shape as the
     locked email box: the answer stands, the control goes.

     Sticky for the page's life, and carried in the draft: the student's
     first edit ends the *live mirror* of the record (prefillSessionLive)
     and takes student_id off the URL, but it does not turn them back into
     someone who has not said who they are, and a question reappearing
     mid-form would read as a bug.
     ========================================================= */
  var prefillLinkSession = false;
  function beginPrefillLinkSession() {
    prefillLinkSession = true;
    enforcePrefillLinkPresentation();
  }
  // Re-asserted from updatePersonGroups, which the contact-field
  // MutationObserver already runs — a HubSpot re-render swaps in a fresh,
  // visible radio group otherwise.
  function enforcePrefillLinkPresentation() {
    syncEmptyFieldsets();
    enforceLinkPresets();
    if (!prefillLinkSession) return;
    if (!featureEnabled("hideContactTypeOnPrefill")) return;
    var radio = q(FIELD_SELECTORS.contactType);
    // Hidden on the field wrapper, not on the dependent container HubSpot
    // renders around it — the Student Information group lives in there too.
    if (radio) hideFieldWrapper(radio);
    // Safe to hide outright: the field is optional, so HubSpot has nothing to
    // validate on it. A required field hidden this way blocks the submit with
    // an error nobody can see — see the school placeholder.
    if (featureEnabled("hideReferralCodeOnPrefill")) {
      var referralCode = q(FIELD_SELECTORS.referralCodeEntered);
      if (referralCode) hideFieldWrapper(referralCode);
    }
  }
  /* =========================================================
     STUDENT / GUARDIAN PERSON GROUP CARDS
     -----------------------------------------------------------
     On the Guardian flow the form collects two people, and prefixing all
     eight field labels ("Student First Name", "Guardian First Name", ...)
     reads as a wall of repetition (Luke, 19 Aug 2026). Instead, each
     person's four fields are grouped into a card headed "Student" or
     "Guardian" once, and the labels inside drop their prefix.

     Two constraints shape the implementation:
     - Nodes are never moved or wrapped: HubSpot re-renders swap nodes
       mid-flow, so the "card" is a header element inserted BEFORE the
       group plus classes painted ON the existing rows — the student rows
       are the field wrappers themselves (direct flex children of
       .hs-dependent-field), the guardian rows are top-level fieldsets.
     - The prefix stays in the DOM for screen readers and the error
       summary: the visible label is "First Name" but the label element
       reads "Student First Name" via a visually-hidden prefix span, so
       two bare "First Name" chips can never appear in the error rollup.

     Rendered as one "Contact Information" container on BOTH flows. Two
     renderings share the container and its pill-labelled top edge,
     selected via personGroupsVariant in window.ContourForm1Config:
     - "stacked" (default): both people visible at once — a "Guardian"
       segment header, the four guardian fields, a "Student" segment
       header, the four student fields, one continuous box. The team
       preferred seeing both over switching (Angad, 21 Aug 2026);
       guardian-first so the visitor leads with their own details
       (Amrit, 1 Sep 2026).
     - "tabs": the same box with a Student / Guardian tab strip, one
       person visible at a time. Parked for possible reuse, not deleted
       (Amrit, 21 Aug 2026). Tabs hide required fields, so the error
       summary work below auto-switches to the tab holding an error and
       marks it — that machinery no-ops while stacked is on.

     Four earlier renderings (per-person cards, separator headings in
     three alignments) were built and rejected in screenshot reviews
     before these — see the session changelog for that trail.
     ========================================================= */
  var PERSON_GROUPS_VARIANT_DEFAULT = "stacked";
  function personGroupsVariant() {
    var overrides = window.ContourForm1Config;
    var variant = overrides && overrides.personGroupsVariant;
    if (variant === "stacked" || variant === "tabs") return variant;
    return PERSON_GROUPS_VARIANT_DEFAULT;
  }
  var PERSON_CARD_ROW_CLASS = "contour-person-card__row";
  var PERSON_GROUPS = [{
    id: "student",
    title: "Student",
    // On desktop the last TWO rows are the card's bottom edge (email and
    // phone sit side by side); the mobile stylesheet stands the email
    // field's bottom border down again when the tiles stack.
    bottomCount: 2,
    fields: [
      { selector: FIELD_SELECTORS.studentFirstName, prefix: "Student", visible: "First Name" },
      { selector: FIELD_SELECTORS.studentLastName, prefix: "Student", visible: "Last Name" },
      { selector: FIELD_SELECTORS.studentEmail, prefix: "Student", visible: "Email" },
      { selector: FIELD_SELECTORS.studentPhone, prefix: "Student", visible: "Phone Number" }
    ]
  }, {
    id: "guardian",
    title: "Guardian",
    bottomCount: 1,
    fields: [
      { selector: FIELD_SELECTORS.firstName, prefix: "Guardian", visible: "First Name" },
      { selector: FIELD_SELECTORS.lastName, prefix: "Guardian", visible: "Last Name" },
      { selector: FIELD_SELECTORS.emailTemp, prefix: "Guardian", visible: "Email" },
      { selector: FIELD_SELECTORS.guardianPhone, prefix: "Guardian", visible: "Phone Number" }
    ]
  }];
  function findLabelSpan(selector) {
    var field = q(selector);
    var wrap = field ? fieldWrapper(field) : null;
    var label = wrap ? wrap.querySelector("label") : null;
    if (!label) return null;
    var spans = label.querySelectorAll("span");
    for (var i = 0; i < spans.length; i++) {
      if (!/hs-form-required/.test(spans[i].className)) return spans[i];
    }
    return null;
  }
  // Idempotent on purpose: this runs from a childList MutationObserver, so a
  // write that re-creates identical nodes would retrigger the observer forever.
  // prefixOverride swaps the hidden screen-reader prefix — the guardian
  // fields belong to the visitor themselves on the Student flow, where their
  // full name is "Your First Name", not "Guardian First Name".
  function setPersonFieldLabel(config, shortened, prefixOverride) {
    var span = findLabelSpan(config.selector);
    if (!span) return;
    var prefix = prefixOverride || config.prefix;
    var mode = (shortened ? "short:" : "full:") + prefix;
    // The marker only ever arrives together with the matching content, and a
    // HubSpot re-render replaces the whole span, marker included — so the
    // marker alone says whether this span is already in the requested state.
    if (span.getAttribute("data-contour-label-mode") === mode) return;
    span.setAttribute("data-contour-label-mode", mode);
    if (!shortened) {
      span.textContent = prefix + " " + config.visible;
      return;
    }
    span.textContent = "";
    var sr = document.createElement("span");
    sr.className = "contour-sr-only";
    sr.textContent = prefix + " ";
    span.appendChild(sr);
    span.appendChild(document.createTextNode(config.visible));
  }
  // A group row is the node whose siblings lay out vertically: the field
  // wrapper itself for the student fields (direct children of HubSpot's
  // .hs-dependent-field container) and the enclosing top-level fieldset for
  // the guardian pair rows.
  function personGroupRow(fieldEl) {
    var wrap = fieldEl ? fieldWrapper(fieldEl) : null;
    if (!wrap) return null;
    var row = wrap;
    // The section card's content wrapper is a stop like formRoot: walking
    // past it would hand back the whole card as the "row" and anchor the
    // person band outside its own section.
    while (row.parentElement && row.parentElement !== formRoot && !(row.parentElement.classList && (row.parentElement.classList.contains("hs-dependent-field") || row.parentElement.classList.contains("contour-section-box__content-inner")))) {
      row = row.parentElement;
    }
    return row.parentElement ? row : null;
  }
  function personGroupRows(group) {
    var rows = [];
    group.fields.forEach(function (config) {
      var row = personGroupRow(q(config.selector));
      if (row && rows.indexOf(row) === -1) rows.push(row);
    });
    return rows;
  }
  function clearPersonGroupClasses(group) {
    qAll("." + PERSON_CARD_ROW_CLASS + "--" + group.id).forEach(function (node) {
      node.classList.remove(PERSON_CARD_ROW_CLASS, PERSON_CARD_ROW_CLASS + "--" + group.id, PERSON_CARD_ROW_CLASS + "--bottom");
    });
  }
  function applyPersonGroupRowClasses(group, rows, bottomCountOverride) {
    // bottomCountOverride = 0 keeps a group's rows open-ended — stacked
    // rendering runs the box straight through the student rows into the
    // guardian segment, so only the last group closes the container.
    var bottomCount = bottomCountOverride === undefined ? group.bottomCount : bottomCountOverride;
    clearPersonGroupClasses(group);
    rows.forEach(function (row, index) {
      row.classList.add(PERSON_CARD_ROW_CLASS, PERSON_CARD_ROW_CLASS + "--" + group.id);
      if (index >= rows.length - bottomCount) row.classList.add(PERSON_CARD_ROW_CLASS + "--bottom");
    });
  }
  function clearPersonGroupHost() {
    qAll(".contour-person-group-host").forEach(function (node) {
      node.classList.remove("contour-person-group-host");
    });
  }
  function updatePersonGroups() {
    if (!formRoot) return;
    injectPersonGroupStyles();
    // Piggybacks on this function's coverage (init, prefill, radio change,
    // and the contact-field MutationObserver): the native phone widget's
    // country list gets its non-ASCII parentheticals stripped so both phone
    // selects name countries the same way.
    normalizeNativePhoneCountryNames();
    // A re-render repair as much as a first-paint decision, and this function
    // already runs everywhere one is needed: init, prefill, the radio change,
    // and the contact-field MutationObserver.
    enforcePrefillLinkPresentation();
    ensureReferralCodeBeforeContactMethod();
    var guardian = isGuardianContactType();
    var enabled = featureEnabled("personGroups");
    var variant = personGroupsVariant();
    if (!enabled || variant !== "tabs") teardownPersonTabs(guardian);
    if (!enabled || variant !== "stacked") teardownPersonStacked();
    if (!enabled) {
      // The flag also owns the label state: with the grouping gone the
      // student fields go back to their native full labels. Guardian fields
      // belong to the Your/Guardian relabel table, restored by the teardowns.
      PERSON_GROUPS[0].fields.forEach(function (config) {
        setPersonFieldLabel(config, false);
      });
      // The guardian block is its own feature and does not ride on the person
      // grouping: turning the segments off must not strand four boxes above
      // the visitor's own rows.
      updateAddGuardian();
      return;
    }
    if (variant === "tabs") updatePersonTabs(guardian); else updatePersonStacked(guardian);
    // After the person segments, so the block's anchor — the last of the
    // visitor's own rows — is already in its final position for this pass.
    updateAddGuardian();
  }
  /* =========================================================
     PERSON GROUP STACKED SEGMENTS — the "stacked" variant
     -----------------------------------------------------------
     The same Contact Information container as the tabs, with both people
     visible at once: a static "Guardian" segment header on the box's top
     edge, the guardian fields, a "Student" segment header partway down,
     the student fields, one continuous box (guardian first — the visitor
     leads with their own details; Amrit, 1 Sep 2026). No fields are ever
     hidden, so none of the tab error machinery is needed — it gates
     itself on the tab strip existing.
     ========================================================= */
  function ensurePersonStaticHeader(id, anchorRow, withCorner, isVisitor) {
    var existing = formRoot.querySelector('[data-contour-person-static="' + id + '"]');
    if (!anchorRow || !anchorRow.parentNode) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (!existing) {
      existing = document.createElement("div");
      existing.setAttribute("data-contour-person-static", id);
      existing.className = "contour-person-tabs contour-person-tabs--static";
      // Plain small-caps headers, no pills — "Student Contact Information" /
      // "Guardian Contact Information" say everything the pill plus corner
      // label used to (Amrit's review, 21 Aug 2026).
      var title = document.createElement("span");
      title.className = "contour-person-tabs__heading";
      // The label is its own span (not a bare text node) so the centred
      // separator rule can paint behind the band and mask out under the text.
      var label = document.createElement("span");
      label.className = "contour-person-tabs__label";
      label.textContent = headerLabel((id === "student" ? "Student" : "Guardian") + " Details");
      title.appendChild(label);
      existing.appendChild(title);
    }
    // Which band leads the box swaps with the flow (the guardian's own
    // segment heads the Guardian flow), so the mid-box treatment is a
    // per-pass toggle rather than a fact fixed at creation.
    existing.classList.toggle("contour-person-tabs--mid", !withCorner);
    // "You" leads the segment belonging to whoever is filling the form in —
    // the guardian on the Guardian flow, the student on their own. The student
    // header serves both flows (their own fields on one, the child's on the
    // other), so the marker is synced on every pass rather than written once
    // at creation, and the heading's own text is never rewritten under it.
    var heading = existing.querySelector(".contour-person-tabs__heading");
    var marker = heading.querySelector(".contour-person-tabs__you");
    var wantsMarker = isVisitor && featureEnabled("personYouPill");
    if (wantsMarker && !marker) {
      marker = document.createElement("span");
      marker.className = "contour-person-tabs__you";
      // "This is you" over plain "You": Amrit wants the pill to carry some
      // width so it reads as a band element, not a stray dot (Amrit, 22 Aug).
      marker.textContent = "This is you";
      heading.insertBefore(marker, heading.firstChild);
    } else if (!wantsMarker && marker) {
      marker.parentNode.removeChild(marker);
      marker = null;
    }
    // Only a badged heading spreads across the band: the badge takes the
    // left edge (landing on the same grid line as the field labels below it)
    // and the title keeps the right. A heading without a badge must stay
    // wholly right-aligned, so the modifier goes on and off with the badge.
    heading.classList.toggle("contour-person-tabs__heading--split", !!marker);
    var labelLeft = !featureEnabled("personLabelRight");
    existing.classList.toggle("contour-person-tabs--label-left", labelLeft);
    // The separator starts past the pill, and the pill's width is copy —
    // "This is you" is three times "You". So the offset is measured, not
    // hardcoded: a fixed 46px left the wider pill sitting on top of the
    // gradient's fade-in, and the rule broke out from behind it at full
    // strength with a hard edge (Amrit, 22 Aug). Skipped while the pill is
    // laid out at zero width (hidden guardian segment) — a later pass, once
    // it is on screen, sets the real number.
    // Whatever leads the band decides where the rule may start: the pill on a
    // right-aligned band, and the whole heading — pill and label together — on
    // a left-aligned one, where the label is what the rule has to clear.
    var leader = labelLeft ? heading : marker;
    var leadWidth = leader ? leader.offsetWidth : 0;
    // Measured off this band's own heading, so each rule sits the same 10px
    // after its own label whatever that label says. Sharing one start across
    // the bands lines the rules up but leaves the shorter label with a longer
    // gap, which is the thing that looked wrong (Amrit, 25 Aug 2026).
    if (leadWidth > 0) existing.style.setProperty("--contour-seg-rule-start", (leadWidth + 10) + "px"); else existing.style.removeProperty("--contour-seg-rule-start");
    if (existing.nextSibling !== anchorRow) anchorRow.parentNode.insertBefore(existing, anchorRow);
    var precededByVisible = false;
    var prev = existing.previousElementSibling;
    while (prev) {
      if (prev.getBoundingClientRect && prev.getBoundingClientRect().height > 0) {
        precededByVisible = true;
        break;
      }
      prev = prev.previousElementSibling;
    }
    existing.classList.toggle("contour-person-tabs--flush", !precededByVisible);
    // On the Guardian flow HubSpot renders the dependent group inside the
    // contact-type field's own fieldset, so the band lands beside the question
    // rather than after the fieldset wrapping it — and misses that fieldset's
    // bottom margin, sitting 20px closer to the Student/Guardian cards than it
    // does on the Student flow. Same question, same gap, so it is made up here
    // (Amrit, 25 Aug 2026).
    var besideQuestion = !!(prev && prev.classList && prev.classList.contains("hs_web_form_contact_type"));
    existing.classList.toggle("contour-person-tabs--beside-question", besideQuestion);
  }
  // The Guardian-first order is a DOM move, not paint: the two guardian
  // fieldsets step inside the dependent host, between the contact-type
  // question and the student rows, and step back out to their native
  // top-level spot when the Student flow needs them to be the visitor's own
  // rows again (guardian details lead, Amrit, 1 Sep 2026). Idempotent —
  // every pass checks the order before touching the tree, or the childList
  // observer that re-runs updatePersonGroups would loop on its own moves.
  function positionGuardianSegment(guardian, studentRows, guardianRows) {
    if (guardianRows.length === 0) return;
    if (guardian) {
      var anchor = studentRows[0];
      var ordered = guardianRows.every(function (fs) {
        return fs.parentElement === anchor.parentElement && !!(fs.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (ordered) return;
      guardianRows.forEach(function (fs) {
        anchor.parentNode.insertBefore(fs, anchor);
      });
      return;
    }
    // With the guardian block on, the Student flow's destination is INSIDE
    // the dependent host rather than out of it: HubSpot renders the guardian's
    // four boxes above the visitor's own rows, and they are React's children
    // of that host and must stay its children (see ADD GUARDIAN DETAILS), so
    // the only way to put them last is to step the visitor's fieldsets in
    // ahead of them. The mirror of the Guardian branch above.
    var addGuardianRows = addGuardianEnabled() ? addGuardianWraps() : [];
    var host = addGuardianHost();
    if (host && addGuardianRows.length > 0 && addGuardianRows[0].parentElement === host) {
      var stop = addGuardianRows[0];
      var placed = guardianRows.every(function (fs) {
        return fs.parentElement === host && !!(fs.compareDocumentPosition(stop) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      if (placed) return;
      guardianRows.forEach(function (fs) {
        host.insertBefore(fs, stop);
      });
      return;
    }
    var contact = q(FIELD_SELECTORS.contactType);
    var wrap = contact ? fieldWrapper(contact) : null;
    var nativeHost = wrap ? wrap.parentElement : null;
    var outer = nativeHost && nativeHost.classList.contains("hs-dependent-field") ? nativeHost.parentElement : null;
    if (!outer || !outer.parentNode || !outer.contains(guardianRows[0])) return;
    var ref = outer.nextSibling;
    guardianRows.forEach(function (fs) {
      outer.parentNode.insertBefore(fs, ref);
    });
  }
  function teardownPersonStacked() {
    var headers = qAll("[data-contour-person-static]");
    // The move outlives the bands, so it is unwound whether or not any
    // band is still standing.
    positionGuardianSegment(false, [], personGroupRows(PERSON_GROUPS[1]));
    if (headers.length === 0) return;
    headers.forEach(function (node) {
      if (node.parentNode) node.parentNode.removeChild(node);
    });
    setPersonTabBridge(false);
  }
  function updatePersonStacked(guardian) {
    var studentRows = guardian ? personGroupRows(PERSON_GROUPS[0]) : [];
    var guardianRows = personGroupRows(PERSON_GROUPS[1]);
    // Mid-render (the dependent group joins the DOM a beat after the radio
    // changes): leave everything as is, the MutationObserver re-runs this.
    if (guardianRows.length === 0 || guardian && studentRows.length === 0) return;
    positionGuardianSegment(guardian, studentRows, guardianRows);
    // The Guardian segment heads the box on the Guardian flow — the visitor's
    // own details lead, the student's follow (Amrit, 1 Sep 2026). On the
    // Student flow the visitor's fields are the only segment, and the
    // Student band keeps the top edge over them.
    ensurePersonStaticHeader("guardian", guardian ? guardianRows[0] : null, true, true);
    ensurePersonStaticHeader("student", guardian ? studentRows[0] : guardianRows[0], !guardian, !guardian);
    clearPersonGroupHost();
    if (guardian) {
      // The student rows close the box now that they sit under the guardian
      // segment, so they keep their native bottomCount.
      applyPersonGroupRowClasses(PERSON_GROUPS[0], studentRows);
      if (studentRows[0].parentElement && studentRows[0].parentElement.classList.contains("hs-dependent-field")) {
        studentRows[0].parentElement.classList.add("contour-person-group-host");
      }
    } else {
      clearPersonGroupClasses(PERSON_GROUPS[0]);
      // The visitor's rows have stepped inside the dependent host to sit above
      // the guardian block, so the host is the box's container here the same
      // way it is on the Guardian flow, and has to lose its own gaps.
      if (guardianRows[0].parentElement === addGuardianHost()) {
        guardianRows[0].parentElement.classList.add("contour-person-group-host");
      }
    }
    // bottomCount 0 on the Guardian flow: the box does not close after the
    // guardian rows — the Student segment continues it.
    applyPersonGroupRowClasses(PERSON_GROUPS[1], guardianRows, guardian ? 0 : undefined);
    setPersonTabBridge(guardian);
    if (guardian) {
      PERSON_GROUPS[0].fields.forEach(function (config) {
        setPersonFieldLabel(config, true);
      });
    }
    PERSON_GROUPS[1].fields.forEach(function (config) {
      setPersonFieldLabel(config, true, guardian ? null : "Your");
    });
  }
  /* =========================================================
     ADD GUARDIAN DETAILS — the Student flow's second person
     -----------------------------------------------------------
     A student signing up for themselves often has a parent who should be on
     the record: they are the ones who take the call, sign the forms and pay
     the invoice. Until now the only way to capture them was to fill the form
     in as the guardian, which a pre-fill link cannot offer at all — the
     "Are you a" question is hidden there, so the flow cannot be switched.

     So the guardian gets four dedicated boxes of his own — guardian_s_first_name,
     guardian_s_last_name, guardian_email, guardian_phone — rendered by HubSpot
     as dependents of web_form_contact_type = Student and therefore absent on
     the Guardian flow, where the visitor IS the guardian and the existing
     fields already hold them. Workflow A's identity resolution has read those
     four properties since it was written (the generic_student_dedicated_guardian
     mode), so nothing downstream changes: the student comes from the generic
     fields, the guardian from these, and Workflow B upserts and associates the
     guardian exactly as it does on the Guardian flow.

     THE FOUR WRAPPERS ARE NEVER MOVED. HubSpot renders them inside the contact
     type question's own .hs-dependent-field, and they are React's children of
     it: the embed removes them from that container the moment the flow
     switches, and a container of ours holding them makes its removeChild throw
     NotFoundError and unmount the whole form. Found the hard way on staging,
     22 Sep 2026 — it is the same rule the person group cards are built on.

     So the block is paint, not structure, exactly as those cards are: a prompt
     row and a "Guardian Details" band inserted as extra children of the same
     host — which HubSpot tolerates, since positionGuardianSegment() has been
     putting the visitor's own fieldsets in there on the Guardian flow all
     along — plus classes painted on the four wrappers where they stand, and
     inline display to open and shut them.

     Ordering falls out of the same move. HubSpot renders dependent fields
     ABOVE the visitor's own rows, so on the Student flow the visitor's two
     fieldsets step INSIDE the host, ahead of the guardian's boxes, instead of
     out of it — the mirror of what the Guardian flow already does with the
     student rows. See positionGuardianSegment().

     The fields are optional in HubSpot on purpose. A required field hidden
     this way blocks the submit with an error nobody can see (see the school
     placeholder), and pressing Remove empties all four so an abandoned
     half-answer cannot reach the CRM.
     ========================================================= */
  var ADD_GUARDIAN_CLASS = "contour-add-guardian";
  var ADD_GUARDIAN_ROW_CLASS = "contour-add-guardian__row";
  var ADD_GUARDIAN_ROW_SUFFIX_LEFT = ".contour-add-guardian__row--left";
  var ADD_GUARDIAN_ROW_SUFFIX_RIGHT = ".contour-add-guardian__row--right";
  var ADD_GUARDIAN_FIELD_NAMES = ["guardian_s_first_name", "guardian_s_last_name", "guardian_email", "guardian_phone"];
  // Same shape as PERSON_GROUPS entries, so setPersonFieldLabel() can shorten
  // these labels the same way: "First Name" on screen under a band that
  // already says Guardian, with the prefix kept in a visually-hidden span so
  // the error summary never shows two bare "First Name" chips.
  var ADD_GUARDIAN_FIELDS = [
    { selector: FIELD_SELECTORS.addGuardianFirstName, prefix: "Guardian", visible: "First Name" },
    { selector: FIELD_SELECTORS.addGuardianLastName, prefix: "Guardian", visible: "Last Name" },
    { selector: FIELD_SELECTORS.addGuardianEmail, prefix: "Guardian", visible: "Email" },
    { selector: FIELD_SELECTORS.addGuardianPhone, prefix: "Guardian", visible: "Phone Number" }
  ];
  var ADD_GUARDIAN_PROMPT_TITLE = "Add a parent or guardian";
  var ADD_GUARDIAN_PROMPT_NOTE = "We'll link them to your record so important updates reach them too.";
  var addGuardianOpen = false;
  /* What the record already has, as the pre-fill answered it.
       -1  no record was fetched — an ordinary visit, the block is the
           visitor's to open
        0  a record with no guardian on it: offer the prompt
        1  exactly one: show that guardian's details, filled in, and no way to
           take them off — an association already exists and this form cannot
           undo it. The fields stay editable, including the address; changing
           it adds a second guardian rather than renaming the first, which the
           note under the box says out loud
       2+  more than one: show nothing. There is no single row that represents
           them, and picking one to edit would quietly hide the others. */
  var addGuardianRecordCount = -1;
  // True while the fields hold a guardian the record supplied rather than one
  // the visitor typed. Only the visitor's own can be taken off again.
  var addGuardianPrefilled = false;
  var addGuardianPrefilledEmail = "";
  function addGuardianEnabled() {
    if (!featureEnabled("addGuardianOnStudentFlow") || isGuardianContactType()) return false;
    // Two or more guardians already: neither the prompt nor the box.
    return addGuardianRecordCount < 2;
  }
  // Called from the pre-fill once the record's associations are known.
  function applyAddGuardianRecord(guardian, count) {
    addGuardianRecordCount = typeof count === "number" ? count : (guardian ? 1 : 0);
    if (addGuardianRecordCount !== 1 || !guardian) return;
    addGuardianPrefilled = true;
    addGuardianPrefilledEmail = lowerTrim(guardian.email || guardian.email_2 || "");
    addGuardianOpen = true;
    setTextWhenPresent(FIELD_SELECTORS.addGuardianFirstName, guardian.firstname, 10);
    setTextWhenPresent(FIELD_SELECTORS.addGuardianLastName, guardian.lastname, 10);
    setTextWhenPresent(FIELD_SELECTORS.addGuardianEmail, guardian.email || guardian.email_2, 10);
    setPhoneValueWhenPresent(FIELD_SELECTORS.addGuardianPhone, guardian.phone, 10);
  }
  function lowerTrim(value) {
    return String(value || "").trim().toLowerCase();
  }
  // The address is left editable on purpose (Amrit, 22 Sep 2026): a student
  // whose parent has changed address should be able to say so. But changing it
  // does not rename the guardian on the record — upsertGuardian searches by
  // address, finds nothing, and creates a second one — so the swap is said out
  // loud rather than left to be discovered in the CRM.
  function refreshAddGuardianEmailNote() {
    var input = q(FIELD_SELECTORS.addGuardianEmail);
    if (!input) return;
    var wrap = fieldWrapper(input) || input.parentElement;
    if (!wrap) return;
    var existing = wrap.querySelector("." + ADD_GUARDIAN_CLASS + "__swap-note");
    var swapped = addGuardianPrefilled && addGuardianPrefilledEmail !== "" &&
      lowerTrim(input.value) !== "" && lowerTrim(input.value) !== addGuardianPrefilledEmail;
    if (!swapped) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return;
    }
    if (existing) return;
    var note = document.createElement("div");
    note.className = "hs-field-desc " + ADD_GUARDIAN_CLASS + "__swap-note";
    note.setAttribute("role", "status");
    note.textContent = "A different address adds a second guardian rather than changing the one already on your record.";
    wrap.appendChild(note);
  }
  // All four or none: a partial set means HubSpot is mid-render, and painting
  // a box around two of them would leave the other two bare.
  function addGuardianWraps() {
    var wraps = [];
    for (var i = 0; i < ADD_GUARDIAN_FIELDS.length; i++) {
      var input = q(ADD_GUARDIAN_FIELDS[i].selector);
      var wrap = input ? fieldWrapper(input) : null;
      if (!wrap) return [];
      wraps.push(wrap);
    }
    return wraps;
  }
  // The .hs-dependent-field HubSpot renders the contact type question and its
  // dependents into. Everything this block injects goes in there beside them.
  function addGuardianHost() {
    var contact = q(FIELD_SELECTORS.contactType);
    var wrap = contact ? fieldWrapper(contact) : null;
    var host = wrap ? wrap.parentElement : null;
    return host && host.classList && host.classList.contains("hs-dependent-field") ? host : null;
  }
  function addGuardianChrome(role) {
    return formRoot ? formRoot.querySelector('[data-contour-add-guardian="' + role + '"]') : null;
  }
  function addGuardianHasValue() {
    for (var i = 0; i < ADD_GUARDIAN_FIELDS.length; i++) {
      var input = q(ADD_GUARDIAN_FIELDS[i].selector);
      if (!input) continue;
      var value = (input.value || "").trim();
      if (value === "") continue;
      // The phone widget seeds a dial code into an otherwise empty box, so
      // "+61" is the unanswered state rather than an answer.
      if (ADD_GUARDIAN_FIELDS[i].selector === FIELD_SELECTORS.addGuardianPhone && phoneNationalDigits(value) === "") continue;
      return true;
    }
    return false;
  }
  function clearAddGuardianValues() {
    ADD_GUARDIAN_FIELDS.forEach(function (config) {
      var input = q(config.selector);
      if (!input) return;
      var boxes = [input];
      var typable = typableInput(input);
      if (typable && typable !== input) boxes.push(typable);
      var group = input.closest ? input.closest(".contour-intl-phone, .hs-fieldtype-intl-phone") : null;
      var mirror = group ? group.querySelector('input[type="hidden"]') : null;
      if (mirror) boxes.push(mirror);
      boxes.forEach(function (box) {
        if ((box.value || "") === "") return;
        box.value = "";
        fireInputEvents(box);
      });
      // Whatever was showing about a value that no longer exists goes with it.
      clearContourError(input, "contour-add-guardian-firstname-error");
      clearContourError(input, "contour-add-guardian-lastname-error");
      clearContourError(input, "contour-add-guardian-email-error");
      input.classList.remove("invalid", "error");
      if (typable && typable !== input) typable.classList.remove("invalid", "error");
    });
    updateInjectedPhoneError(INJECTED_PHONE_FIELDS[1]);
    refreshAllContactFormatErrors();
  }
  function openAddGuardian(focusFirst) {
    addGuardianOpen = true;
    renderAddGuardianState();
    if (focusFirst === false) return;
    var first = q(FIELD_SELECTORS.addGuardianFirstName);
    if (!first) return;
    try {
      first.focus();
    } catch (err) { }
  }
  function closeAddGuardian() {
    if (addGuardianPrefilled) return;
    addGuardianOpen = false;
    clearAddGuardianValues();
    renderAddGuardianState();
    var prompt = addGuardianChrome("prompt");
    var cta = prompt ? prompt.querySelector("." + ADD_GUARDIAN_CLASS + "__cta") : null;
    if (!cta) return;
    try {
      cta.focus();
    } catch (err) { }
  }
  // Re-asserted on every pass, not written once: HubSpot replaces these
  // wrappers whenever its own validation fires, and a fresh wrapper arrives
  // without the inline display that was keeping it shut.
  /* The email recognition panel — "we have this as a guardian's address", "is
     this you?" — renders in the same place, in the same grey, at the same
     width. Two of them stacked read as one control that has been drawn twice,
     and the visitor has to work out which question is theirs to answer.

     The panel wins: it is a question about the address they have just typed,
     and it has to be settled before adding anyone else is a sensible offer.
     The prompt comes back the moment it goes (Amrit, 23 Sep 2026). */
  function studentRecognitionPanelShowing() {
    if (!formRoot) return false;
    var panel = formRoot.querySelector("." + STUDENT_RECOGNITION_PANEL_CLASS);
    // An empty panel is one this file has built but not filled — it holds no
    // question, so it is not competing with anything.
    return !!panel && panel.childNodes.length > 0 && isElementVisible(panel);
  }
  function renderAddGuardianState() {
    var prompt = addGuardianChrome("prompt");
    var band = addGuardianChrome("band");
    var wraps = addGuardianWraps();
    if (!prompt || !band || wraps.length === 0) return;
    prompt.style.display = addGuardianOpen || studentRecognitionPanelShowing() ? "none" : "";
    band.style.display = addGuardianOpen ? "" : "none";
    // A guardian the record supplied is already associated, and nothing this
    // form does can undo that — so there is no cross to offer. One the visitor
    // added in this session is theirs to take off again.
    var close = band.querySelector("." + ADD_GUARDIAN_CLASS + "__close");
    if (close) close.style.display = addGuardianPrefilled ? "none" : "";
    if (addGuardianOpen) syncAddGuardianBandRule(band);
    refreshAddGuardianEmailNote();
    wraps.forEach(function (wrap) {
      // display, not just an attribute: isElementVisible() walks the inline
      // display flags, and that walk is what keeps a shut field out of the
      // submit gate, the deliverability lookup and the error summary.
      if (addGuardianOpen) wrap.style.removeProperty("display");
      else wrap.style.display = "none";
    });
  }
  function addGuardianIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    // A head and shoulders with a plus beside it, drawn as strokes so it
    // inherits the navy the rest of the row is set in.
    path.setAttribute("d", "M9.5 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm0 1.75c-3.2 0-5.75 1.7-5.75 3.8V19h11.5v-1.95c0-2.1-2.55-3.8-5.75-3.8ZM18 8.5v5M15.5 11h5");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.6");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
    return svg;
  }
  function buildAddGuardianPrompt() {
    var prompt = document.createElement("div");
    prompt.setAttribute("data-contour-add-guardian", "prompt");
    prompt.className = ADD_GUARDIAN_CLASS + "__prompt";
    var icon = document.createElement("span");
    icon.className = ADD_GUARDIAN_CLASS + "__icon";
    icon.appendChild(addGuardianPlusIcon());
    var copy = document.createElement("div");
    copy.className = ADD_GUARDIAN_CLASS + "__copy";
    var title = document.createElement("span");
    title.className = ADD_GUARDIAN_CLASS + "__title";
    title.textContent = ADD_GUARDIAN_PROMPT_TITLE;
    var note = document.createElement("span");
    note.className = ADD_GUARDIAN_CLASS + "__note";
    note.textContent = ADD_GUARDIAN_PROMPT_NOTE;
    copy.appendChild(title);
    copy.appendChild(note);
    // The button sits behind a hairline the same 24px off as the recognition
    // panel's "That's me", so the two rows read as one pattern.
    var actions = document.createElement("div");
    actions.className = ADD_GUARDIAN_CLASS + "__actions";
    var cta = document.createElement("button");
    cta.type = "button";
    cta.className = ADD_GUARDIAN_CLASS + "__cta";
    // The person-with-a-plus goes on the button and the bare plus on the
    // badge, not the other way round: the button is the action, so it wears
    // the thing being added (Amrit, 23 Sep 2026).
    cta.appendChild(addGuardianIcon());
    cta.appendChild(document.createElement("span")).textContent = "Add Guardian/Parent";
    cta.addEventListener("click", function () {
      openAddGuardian(true);
    });
    actions.appendChild(cta);
    prompt.appendChild(icon);
    prompt.appendChild(copy);
    prompt.appendChild(actions);
    return prompt;
  }
  // Built out of the person segment band's own classes rather than a lookalike:
  // the pill, the tapering rule and the 30px band come from
  // injectPersonGroupStyles and the section box rules, so "Guardian Details"
  // lands on the same grid line as "Student Details" above it and moves with it
  // if either is ever restyled (Amrit, 22 Sep 2026).
  function buildAddGuardianBand() {
    var band = document.createElement("div");
    band.setAttribute("data-contour-add-guardian", "band");
    band.className = "contour-person-tabs contour-person-tabs--static contour-person-tabs--mid " + ADD_GUARDIAN_CLASS + "__band";
    var heading = document.createElement("span");
    heading.className = "contour-person-tabs__heading";
    var label = document.createElement("span");
    label.className = "contour-person-tabs__label";
    label.textContent = headerLabel("Guardian Details");
    heading.appendChild(label);
    var close = document.createElement("button");
    close.type = "button";
    close.className = ADD_GUARDIAN_CLASS + "__close";
    // The cross alone was a 22px target and too quiet to read as a control.
    // It stays wordless — the ring around it is what marks it as a button, and
    // a label beside the pill competed with it (Amrit, 23 Sep 2026). The name
    // is carried for screen readers only.
    close.setAttribute("aria-label", "Remove guardian details");
    close.setAttribute("title", "Remove guardian details");
    close.appendChild(addGuardianCrossIcon());
    close.addEventListener("click", closeAddGuardian);
    band.appendChild(heading);
    band.appendChild(close);
    return band;
  }
  function addGuardianPlusIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M8 3v10M3 8h10");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    // Heavier than the drawn glyphs elsewhere: knocked out white on the blue
    // disc a 2-unit stroke reads thin at 32px.
    path.setAttribute("stroke-width", "2.6");
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
    return svg;
  }
  function addGuardianCrossIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M4 4l8 8M12 4l-8 8");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.9");
    path.setAttribute("stroke-linecap", "round");
    svg.appendChild(path);
    return svg;
  }
  // Idempotent, and it only ever touches the tree when the order is already
  // wrong: this runs from a childList MutationObserver, so a write on every
  // pass would retrigger the observer forever.
  function placeAddGuardianChrome(node, host, anchor) {
    if (node.parentElement !== host || node.nextSibling !== anchor) host.insertBefore(node, anchor);
  }
  // The rule starts past the pill, and the pill's width is copy. Measured the
  // same way ensurePersonStaticHeader measures its own, and skipped while the
  // band is laid out at zero width — a later pass, once it is on screen, sets
  // the real number.
  function syncAddGuardianBandRule(band) {
    band.classList.toggle("contour-person-tabs--label-left", !featureEnabled("personLabelRight"));
    var heading = band.querySelector(".contour-person-tabs__heading");
    var width = heading ? heading.offsetWidth : 0;
    if (width > 0) band.style.setProperty("--contour-seg-rule-start", (width + 10) + "px");
    else band.style.removeProperty("--contour-seg-rule-start");
    // And stop short of the close control rather than running under it. Its
    // width is copy too, so it is measured the same way the pill is.
    var close = band.querySelector("." + ADD_GUARDIAN_CLASS + "__close");
    var closeWidth = close && close.style.display !== "none" ? close.offsetWidth : 0;
    if (closeWidth > 0) band.style.setProperty("--contour-add-guardian-rule-end", (closeWidth + 14) + "px");
    else band.style.removeProperty("--contour-add-guardian-rule-end");
  }
  function teardownAddGuardian() {
    ["prompt", "band"].forEach(function (role) {
      var node = addGuardianChrome(role);
      if (node && node.parentNode) node.parentNode.removeChild(node);
    });
    // Whatever is left of the paint comes off the wrappers, for the case where
    // they are still standing — the flag turned off rather than the flow
    // switched, where HubSpot has taken them away itself.
    qAll("." + ADD_GUARDIAN_ROW_CLASS).forEach(function (wrap) {
      wrap.classList.remove(ADD_GUARDIAN_ROW_CLASS, ADD_GUARDIAN_ROW_CLASS + "--left", ADD_GUARDIAN_ROW_CLASS + "--right", ADD_GUARDIAN_ROW_CLASS + "--last");
      wrap.style.removeProperty("display");
    });
    addGuardianOpen = false;
  }
  function updateAddGuardian() {
    if (!formRoot) return;
    if (!addGuardianEnabled()) {
      teardownAddGuardian();
      return;
    }
    var host = addGuardianHost();
    var wraps = addGuardianWraps();
    // Mid-render, or a form that has not been published with the four fields
    // yet: leave the page exactly as it is. The contact-field MutationObserver
    // runs this again the moment they arrive.
    if (!host || wraps.length === 0 || wraps[0].parentElement !== host) {
      teardownAddGuardian();
      return;
    }
    injectAddGuardianStyles();
    var prompt = addGuardianChrome("prompt") || buildAddGuardianPrompt();
    var band = addGuardianChrome("band") || buildAddGuardianBand();
    // Band first, then the prompt in front of it: anchoring both on the same
    // node makes each insert move the other's next sibling, and this runs from
    // a childList observer that would then chase its own tail forever.
    placeAddGuardianChrome(band, host, wraps[0]);
    placeAddGuardianChrome(prompt, host, band);
    syncAddGuardianBandRule(band);
    wraps.forEach(function (wrap, index) {
      if (!wrap.classList.contains(ADD_GUARDIAN_ROW_CLASS)) wrap.classList.add(ADD_GUARDIAN_ROW_CLASS);
      // Which side wall a row carries is its position among the FOUR, and
      // nothing in CSS can count that: :nth-of-type would count the contact
      // type question, the prompt and the band as well, since all three are
      // divs in the same host, and every row would take the wrong wall.
      wrap.classList.toggle(ADD_GUARDIAN_ROW_CLASS + "--left", index % 2 === 0);
      wrap.classList.toggle(ADD_GUARDIAN_ROW_CLASS + "--right", index % 2 === 1);
      wrap.classList.toggle(ADD_GUARDIAN_ROW_CLASS + "--last", index === wraps.length - 1);
    });
    // A value that arrived without the prompt being pressed — a restored
    // draft, a browser autofill — opens the block rather than hiding an
    // answer the visitor can no longer see or correct.
    if (!addGuardianOpen && addGuardianHasValue()) addGuardianOpen = true;
    ADD_GUARDIAN_FIELDS.forEach(function (config) {
      setPersonFieldLabel(config, true);
    });
    bindAddGuardianEmailWatch();
    renderAddGuardianState();
  }
  var ADD_GUARDIAN_EMAIL_BOUND_ATTR = "data-contour-add-guardian-email";
  function bindAddGuardianEmailWatch() {
    var input = q(FIELD_SELECTORS.addGuardianEmail);
    if (!input || input.getAttribute(ADD_GUARDIAN_EMAIL_BOUND_ATTR) === "1") return;
    input.setAttribute(ADD_GUARDIAN_EMAIL_BOUND_ATTR, "1");
    input.addEventListener("input", refreshAddGuardianEmailNote);
    input.addEventListener("blur", refreshAddGuardianEmailNote);
  }
  function injectAddGuardianStyles() {
    if (document.getElementById("contour-add-guardian-styles")) return;
    var navy = "#0C3166";
    var line = "rgba(12, 49, 102, 0.12)";
    var muted = "rgba(12, 49, 102, 0.62)";
    var wash = "rgba(12, 49, 102, 0.045)";
    var danger = "#C8102E";
    var block = ".hs-form ." + ADD_GUARDIAN_CLASS;
    var row = ".hs-form ." + ADD_GUARDIAN_ROW_CLASS;
    var style = document.createElement("style");
    style.id = "contour-add-guardian-styles";
    style.textContent = "" +
      /* --- the resting prompt ---------------------------------------------
         A quiet grey panel rather than another white card: the contact rows
         around it are already white on the card, and a third white box read as
         a field group the visitor had missed rather than an offer (Amrit,
         22 Sep 2026). */
      block + "__prompt { display: flex; align-items: center; gap: 14px; box-sizing: border-box; width: 100%; flex: 0 0 100%; grid-column: 1 / -1; margin: 18px 0 30px; padding: 16px 20px; background: " + wash + "; border: 1px solid " + line + "; border-radius: 16px; transition: background-color .15s ease, border-color .15s ease; }" +
      block + "__prompt:hover { background: rgba(12, 49, 102, 0.06); border-color: rgba(12, 49, 102, 0.20); }" +
      /* The badge is a rounded rectangle wider than it is tall, ringed the way
         the segment pills are, so it reads as a piece of the same set rather
         than a stray avatar. */
      // The recognition panel's disc, to the pixel: 32px, a 2px navy ring and
      // the same #007AFF fill, white glyph. It is a badge, not a control, so
      // nothing happens to it on hover (Amrit, 23 Sep 2026).
      block + "__icon { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 auto; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid " + navy + "; border-radius: 50%; background: #007AFF; color: #FFFFFF; }" +
      block + "__icon svg { width: 17px; height: 17px; display: block; }" +
      block + "__copy { display: flex; flex-direction: column; gap: 2px; min-width: 0; margin-right: auto; }" +
      block + "__title { font-size: 15px; font-weight: 600; line-height: 1.3; color: " + navy + "; }" +
      block + "__note { font-size: 13px; line-height: 1.4; color: " + muted + "; }" +
      // Filled navy, white label, a plus ahead of the word — the page's own
      // primary button, so the offer reads as the action it is.
      // The hairline the recognition panel sets its own button behind.
      block + "__actions { display: flex; align-items: center; flex: 0 0 auto; align-self: stretch; padding-left: 24px; border-left: 1px solid rgba(12, 49, 102, 0.12); }" +
      // Lifted straight off __send--switch, so "Add Guardian/Parent" and
      // "That's me" lighten and glow by the same amounts.
      block + "__cta { display: inline-flex; align-items: center; gap: 8px; white-space: nowrap; flex: 0 0 auto; appearance: none; -webkit-appearance: none; font: inherit; font-size: 14px; font-weight: 700; line-height: 1.3; padding: 10px 20px; border-radius: 999px; border: 0; background: " + navy + "; color: #FFFFFF; cursor: pointer; transition: background-color .15s ease, transform .15s ease, box-shadow .15s ease; }" +
      block + "__cta:hover { background: #164C93; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(12, 49, 102, 0.22); }" +
      block + "__cta:active { transform: translateY(0); box-shadow: 0 1px 4px rgba(12, 49, 102, 0.20); }" +
      block + "__cta:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12, 49, 102, 0.30); }" +
      block + "__cta svg { width: 17px; height: 17px; display: block; }" +
      /* --- the opened section ----------------------------------------------
         No box of its own. The band is the person segment band — pill plus
         tapering rule — and the four rows are laid out exactly as the Student
         Details rows above them, so the two segments read as one list of
         people rather than a card inside a card. */
      block + "__band { justify-content: flex-start; }" +
      // The rule stops short of the cross instead of running under it.
      ".hs-form .contour-section-box ." + ADD_GUARDIAN_CLASS + "__band::before { right: var(--contour-add-guardian-rule-end, 30px); }" +
      // An outline pill in the red the cross is drawn in — the same shape the
      // segment labels wear, so it belongs on the band it sits in.
      // A round button with a ring, no word: the ring is what says "control",
      // and it sits on the band as its own shape rather than as a second label
      // beside the pill. 28px is the target; the cross inside stays 13.
      block + "__close { display: inline-flex; align-items: center; justify-content: center; margin-left: auto; flex: 0 0 auto; width: 28px; height: 28px; padding: 0; box-sizing: border-box; appearance: none; -webkit-appearance: none; border: 1px solid rgba(200, 16, 46, 0.45); border-radius: 50%; background: transparent; color: " + danger + "; cursor: pointer; transition: background-color .15s ease, border-color .15s ease; }" +
      block + "__close:hover { background: rgba(200, 16, 46, 0.08); border-color: " + danger + "; }" +
      block + "__close:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(200, 16, 46, 0.25); }" +
      block + "__close svg { width: 13px; height: 13px; display: block; }" +
      // Measured off the live Student Details rows so the columns line up.
      row + " { flex: 0 0 50% !important; box-sizing: border-box; margin: 0 !important; padding: 12px 12px 18px 0; }" +
      row + "--right { padding: 12px 0 18px 12px; }" +
      // HubSpot's own 8px gutter on .input is zeroed for the two-column
      // fieldsets by the page stylesheet, but these rows are not in one — left
      // alone their boxes came up 8px short of the Student Details boxes above.
      row + " > .input { margin-right: 0 !important; }" +
      row + "--last { margin-bottom: 8px !important; }" +
      block + "__swap-note { margin-top: 6px; font-size: 12.5px; line-height: 1.4; color: " + muted + "; }" +
      /* On a phone the rows stack full width and the prompt becomes badge +
         copy on one line with the button under them. Left as a wrapping flex
         row the badge sat alone on a line of its own above the title.

         The copy runs to three lines at 375px, and centring the badge against
         that block left it floating beside the middle line, detached from the
         heading it belongs to — so it aligns to the top instead. The gaps and
         the panel's own padding open up with it: at 12px the button sat hard
         against the copy above it and close to the panel edge (Amrit,
         23 Sep 2026). */
      "@media screen and (max-width: 767px) {" +
      row + ", " + row + "--right { flex: 0 0 100% !important; padding: 10px 0 14px; }" +
      block + "__prompt { display: grid; grid-template-columns: auto 1fr; column-gap: 14px; row-gap: 18px; align-items: start; padding: 18px; }" +
      block + "__actions { grid-column: 1 / -1; padding-left: 0; border-left: 0; }" +
      block + "__cta { width: 100%; justify-content: center; padding: 12px 20px; }" +
      block + "__band { padding-right: 0; }" +
      "}";
    document.head.appendChild(style);
  }
  // The prompt's badge sits on the card, which is white — named here so the
  // one token is not spelled out twice.
  function cardBgToken() {
    return "#FFFFFF";
  }

  /* =========================================================
     PERSON GROUP TABS — the "tabs" variant
     -----------------------------------------------------------
     One "Contact Information" container whose top edge is a tab strip.
     Guardian flow: Student and Guardian tabs, one person's four fields
     visible at a time. Student flow: a single Student tab over the
     visitor's own fields. The strip is an injected element and the
     "container" is paint on the existing rows, so nodes still never
     move; switching tabs toggles display on the other person's rows
     (marked, so only displays this code set are ever unwound).

     Tabs hide required fields, so three safeguards keep errors visible:
     the error summary auto-switches to the tab that holds errors, its
     field chips switch tabs before scrolling, and a tab with errors in
     it carries a red badge.
     ========================================================= */
  var activePersonTab = "student";
  var lastPersonTabFlow = null;
  function personTabStrip() {
    return formRoot ? formRoot.querySelector("[data-contour-person-tabs]") : null;
  }
  function personGroupIdForWrap(wrap) {
    if (!wrap) return null;
    for (var g = 0; g < PERSON_GROUPS.length; g++) {
      for (var f = 0; f < PERSON_GROUPS[g].fields.length; f++) {
        var el = q(PERSON_GROUPS[g].fields[f].selector);
        if (el && wrap.contains(el)) return PERSON_GROUPS[g].id;
      }
    }
    return null;
  }
  // Chips in the error summary call this before scrolling: a field on the
  // hidden tab has no box to scroll to until its tab is brought forward.
  function revealPersonTabForWrap(wrap) {
    if (!personTabStrip() || !isGuardianContactType()) return;
    var id = personGroupIdForWrap(wrap);
    if (id && id !== activePersonTab) {
      activePersonTab = id;
      updatePersonGroups();
    }
  }
  // Called when the error summary renders: badge each tab that holds a
  // blocked field, and if every blocked contact field sits on the hidden
  // tab, bring that tab forward rather than pointing at an invisible error.
  function updatePersonTabErrorState(wraps) {
    var strip = personTabStrip();
    if (!strip) return;
    var counts = { student: 0, guardian: 0 };
    (wraps || []).forEach(function (wrap) {
      var id = personGroupIdForWrap(wrap);
      if (id) counts[id]++;
    });
    Array.prototype.slice.call(strip.querySelectorAll("[data-person-tab]")).forEach(function (btn) {
      btn.classList.toggle("is-errored", counts[btn.getAttribute("data-person-tab")] > 0);
    });
    if (isGuardianContactType() && counts[activePersonTab] === 0) {
      var other = activePersonTab === "student" ? "guardian" : "student";
      if (counts[other] > 0) {
        activePersonTab = other;
        updatePersonGroups();
      }
    }
  }
  function clearPersonTabErrorState() {
    var strip = personTabStrip();
    if (!strip) return;
    Array.prototype.slice.call(strip.querySelectorAll("[data-person-tab]")).forEach(function (btn) {
      btn.classList.remove("is-errored");
    });
  }
  function ensurePersonTabStrip(anchorRow, guardian) {
    var strip = personTabStrip();
    if (!strip) {
      strip = document.createElement("div");
      strip.className = "contour-person-tabs";
      strip.setAttribute("data-contour-person-tabs", "1");
      strip.addEventListener("click", function (event) {
        var btn = event.target && event.target.closest ? event.target.closest("[data-person-tab]") : null;
        if (!btn) return;
        var id = btn.getAttribute("data-person-tab");
        if (id && id !== activePersonTab) {
          activePersonTab = id;
          updatePersonGroups();
        }
      });
    }
    var mode = guardian ? "dual" : "single";
    if (strip.getAttribute("data-contour-tabs-mode") !== mode) {
      strip.setAttribute("data-contour-tabs-mode", mode);
      strip.innerHTML = "";
      var tabs = guardian ? ["student", "guardian"] : ["student"];
      tabs.forEach(function (id) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "contour-person-tab";
        btn.setAttribute("data-person-tab", id);
        btn.appendChild(document.createTextNode(id === "student" ? "Student" : "Guardian"));
        // Both people are compulsory — the asterisk says so in the same
        // voice as the field labels.
        var req = document.createElement("span");
        req.className = "contour-person-tab__req";
        req.setAttribute("aria-hidden", "true");
        req.textContent = "*";
        btn.appendChild(req);
        strip.appendChild(btn);
      });
      var title = document.createElement("span");
      title.className = "contour-person-tabs__title";
      strip.appendChild(title);
    }
    Array.prototype.slice.call(strip.querySelectorAll("[data-person-tab]")).forEach(function (btn) {
      var selected = btn.getAttribute("data-person-tab") === activePersonTab;
      btn.classList.toggle("is-active", selected);
      btn.setAttribute("aria-pressed", selected ? "true" : "false");
    });
    // The corner label names the tab being looked at, so it reads as the
    // container's heading: "Student Contact Information".
    var titleEl = strip.querySelector(".contour-person-tabs__title");
    var titleText = headerLabel((activePersonTab === "guardian" ? "Guardian" : "Student") + " Details");
    if (titleEl && titleEl.textContent !== titleText) titleEl.textContent = titleText;
    if (strip.nextSibling !== anchorRow) anchorRow.parentNode.insertBefore(strip, anchorRow);
  }
  function setPersonTabBridge(on) {
    // With the Guardian tab forward, the strip (inside HubSpot's dependent
    // container) and the guardian fieldsets (top-level siblings after it)
    // must sit flush so the container reads as one box — the margins between
    // them are stood down.
    qAll(".contour-person-tabbridge").forEach(function (node) {
      node.classList.remove("contour-person-tabbridge");
    });
    if (!on) return;
    var field = q(FIELD_SELECTORS.studentFirstName);
    var wrap = field ? fieldWrapper(field) : null;
    var host = wrap ? wrap.parentElement : null;
    if (!host || !host.classList.contains("hs-dependent-field")) return;
    host.classList.add("contour-person-tabbridge");
    var row = host;
    // Stop at the section card's content as well as formRoot — walking on
    // would tag the card itself and zero out the 20px gap under it.
    while (row.parentElement && row.parentElement !== formRoot && !(row.parentElement.classList && row.parentElement.classList.contains("contour-section-box__content-inner"))) row = row.parentElement;
    if (row !== host) row.classList.add("contour-person-tabbridge");
  }
  function teardownPersonTabs(guardian) {
    var strip = personTabStrip();
    qAll("[data-contour-tab-hidden]").forEach(function (node) {
      node.removeAttribute("data-contour-tab-hidden");
      node.style.removeProperty("display");
    });
    if (!strip) return;
    // The bridge is shared with the stacked rendering, so it only comes
    // down here as part of dismantling an actual tab strip.
    setPersonTabBridge(false);
    if (strip.parentNode) strip.parentNode.removeChild(strip);
    // The other variants re-apply their own label state right after this,
    // but the guardian fields on the Student flow are theirs to restore
    // here — no other path rewrites "Your ..." until the radio changes.
    PERSON_GROUPS[1].fields.forEach(function (config) {
      setPersonFieldLabel(config, false, guardian ? null : "Your");
    });
    lastPersonTabFlow = null;
  }
  function updatePersonTabs(guardian) {
    if (lastPersonTabFlow !== guardian) {
      // Flow changed — always greet a fresh flow on its first tab.
      activePersonTab = "student";
      lastPersonTabFlow = guardian;
    }
    var studentRows = guardian ? personGroupRows(PERSON_GROUPS[0]) : [];
    var guardianRows = personGroupRows(PERSON_GROUPS[1]);
    // Mid-render (the dependent group joins the DOM a beat after the radio
    // changes): leave everything as is, the MutationObserver re-runs this.
    if (guardianRows.length === 0 || guardian && studentRows.length === 0) return;
    if (activePersonTab !== "student" && activePersonTab !== "guardian") activePersonTab = "student";
    var showStudent = guardian && activePersonTab === "student";
    var visibleGroup = showStudent ? PERSON_GROUPS[0] : PERSON_GROUPS[1];
    var visibleRows = showStudent ? studentRows : guardianRows;
    var hiddenRows = !guardian ? [] : showStudent ? guardianRows : studentRows;
    ensurePersonTabStrip(guardian ? studentRows[0] : guardianRows[0], guardian);
    qAll("[data-contour-tab-hidden]").forEach(function (node) {
      if (hiddenRows.indexOf(node) === -1) {
        node.removeAttribute("data-contour-tab-hidden");
        node.style.removeProperty("display");
      }
    });
    hiddenRows.forEach(function (row) {
      if (row.getAttribute("data-contour-tab-hidden") !== "1") {
        row.setAttribute("data-contour-tab-hidden", "1");
        row.style.display = "none";
      }
    });
    PERSON_GROUPS.forEach(function (group) {
      if (group !== visibleGroup) clearPersonGroupClasses(group);
    });
    applyPersonGroupRowClasses(visibleGroup, visibleRows);
    clearPersonGroupHost();
    if (showStudent && visibleRows[0].parentElement && visibleRows[0].parentElement.classList.contains("hs-dependent-field")) {
      visibleRows[0].parentElement.classList.add("contour-person-group-host");
    }
    setPersonTabBridge(guardian && !showStudent);
    if (guardian) {
      PERSON_GROUPS[0].fields.forEach(function (config) {
        setPersonFieldLabel(config, true);
      });
    }
    PERSON_GROUPS[1].fields.forEach(function (config) {
      setPersonFieldLabel(config, true, guardian ? null : "Your");
    });
  }
  function injectPersonGroupStyles() {
    if (document.getElementById("contour-person-group-styles")) return;
    var line = "rgba(12, 49, 102, 0.12)";
    var cardBg = "#FFFFFF";
    var style = document.createElement("style");
    style.id = "contour-person-group-styles";
    style.textContent = "" +
      ".contour-sr-only { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }" +
      // --- tab strip: the container's top edge --------------------------------
      ".hs-form .contour-person-tabs { display: flex; align-items: center; gap: 8px; box-sizing: border-box; width: 100%; flex: 0 0 100%; grid-column: 1 / -1; margin: 12px 0 0; padding: 14px 20px; background: " + cardBg + "; border: 1px solid " + line + "; border-bottom-color: rgba(12, 49, 102, 0.08); border-radius: 16px 16px 0 0; }" +
      // With the Student tab forward the host container's row-gap is zeroed
      // for the tile paint, which would also eat the gap above the strip — the
      // margin makes the strip sit 32px under the radio cards in every state
      // (12px + the 1.25rem gap it loses).
      ".hs-form .contour-person-group-host > .contour-person-tabs { margin: 32px 0 0; }" +
      ".hs-form button.contour-person-tab, .hs-form span.contour-person-tab { display: inline-block; appearance: none; -webkit-appearance: none; border: 1px solid transparent; background: transparent; color: #0C3166; font: inherit; font-size: 14px; font-weight: 700; line-height: 1.3; padding: 7px 18px; border-radius: 999px; cursor: pointer; transition: background-color .15s ease, color .15s ease; }" +
      ".hs-form button.contour-person-tab:not(.is-active):hover { background: rgba(12, 49, 102, 0.06); }" +
      ".hs-form button.contour-person-tab.is-active, .hs-form span.contour-person-tab.is-active { background: #0C3166; color: #FFFFFF; cursor: default; }" +
      ".hs-form button.contour-person-tab:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12, 49, 102, 0.25); }" +
      // Static segment pills (stacked rendering): labels, not controls.
      ".hs-form .contour-person-tab--static { pointer-events: none; }" +
      // The Guardian segment header partway down the stacked box: square
      // shoulders, hairlines above and below, flush against both segments.
      ".hs-form .contour-person-tabs--mid { margin: 0; border-radius: 0; border-top-color: rgba(12, 49, 102, 0.08); }" +
      // The host's 30px bottom margin ends the box on the tabs' Student view,
      // but the stacked box runs on into the Guardian segment below it.
      ".hs-form .hs-dependent-field.contour-person-group-host.contour-person-tabbridge { margin-bottom: 0 !important; }" +
      ".hs-form .contour-person-tab__req { margin-left: 3px; font-weight: 700; }" +
      // A resting tab holding blocked fields takes the error chips' colours —
      // the active tab shows its errors inline, so it stays as it is.
      ".hs-form button.contour-person-tab.is-errored:not(.is-active) { border-color: rgba(200, 16, 46, 0.30); background: rgba(200, 16, 46, 0.05); color: #8A0C22; }" +
      ".hs-form button.contour-person-tab.is-errored:not(.is-active):hover { background: rgba(200, 16, 46, 0.10); }" +
      ".hs-form .contour-person-tabs__title { margin-left: auto; font-weight: " + headerFontWeight(700, 600) + "; " + headerCapsCss(11.5, "0.10em") + " color: rgba(12, 49, 102, 0.55); }" +
      // Static segment headings (stacked rendering): right-aligned in the
      // form's theme navy rather than the corner label's muted tint (Amrit's
      // review, 21 Aug 2026 — a per-segment left rail was also considered and
      // dropped: with no wrapper nodes it needs a positioned overlay that
      // drifts whenever validation errors change a segment's height).
      ".hs-form .contour-person-tabs--static { justify-content: flex-end; }" +
      ".hs-form .contour-person-tabs--static.contour-person-tabs--label-left { justify-content: flex-start; }" +
      // inline-flex so the "You" badge sits optically centred against the
      // heading's cap height rather than on its baseline.
      // min-height is the badge's own height, so a band carrying the badge and
      // a band carrying only text come out the same depth — otherwise the two
      // segment bands on the Guardian flow differ by 5px.
      ".hs-form .contour-person-tabs__heading { display: inline-flex; align-items: center; gap: 8px; min-height: 18px; font-weight: " + headerFontWeight(700, 600) + "; " + headerCapsCss(11.5, "0.10em") + " color: #0C3166; }" +
      // The bands are edges, not rows: the static headers hold one short line,
      // so they take tighter padding than the tab strip's touch targets.
      ".hs-form .contour-person-tabs--static { padding: 10px 24px; }" +
      // The segment names are set off from the field labels below them in
      // one of two ways, or neither — see personLabelOutline and
      // personLabelMarker in FEATURE_DEFAULTS.
      (featureEnabled("personLabelOutline") || featureEnabled("personLabelFill") ?
        // Pill: the name inside a thin navy ring, the shape the site's own
        // buttons wear (team feedback via Amrit, 4 Sep 2026). 18px line box
        // + 3px padding + 1px ring = 26px, inside the 30px band the section
        // boxes pin, and centred on the separator rule by the band's own
        // align-items: center.
        // The ring, not the text, sits on the field labels' grid line: the
        // pill is a box like the inputs under it, and on the grid line it
        // shares a left rail with every input's left edge while its text
        // indents the way text inside an input does. Bleeding it 13px into
        // the gutter (tried 4 Sep) left the ring 10px off the card edge on
        // desktop and 6px on mobile, breaking the card's own 23px gutter.
        ".hs-form .contour-person-tabs--static .contour-person-tabs__label { display: inline-block; color: #0C3166; padding: 3px 12px; border: 1px solid #0C3166; border-radius: 999px; line-height: 18px; }" +
        // Filled: solid navy with the name knocked out white, the same
        // treatment as the section card headers (sectionHeaderTheme2).
        (featureEnabled("personLabelFill") ? ".hs-form .contour-person-tabs--static .contour-person-tabs__label { background: #0C3166; color: #FFFFFF; }" : "")
      : featureEnabled("personLabelMarker") ?
        // Highlighter lime behind the segment names so they stand out from
        // the field labels below them (Amrit, 1 Sep 2026); navy on lime
        // holds ~10:1 where lime text on white was 1.2:1. A marker stroke
        // rather than a printed chip (Amrit's second pass, 1 Sep): a shorter
        // band riding the lower half of the letters, faded overall, tapering
        // out at both ends, faint diagonal streaks for ink texture, and a
        // tiny tilt so it reads as drawn on. z-index: 0 pins a stacking
        // context so the stroke's -1 stays inside the label, above the
        // band's paint.
        ".hs-form .contour-person-tabs--static .contour-person-tabs__label { position: relative; z-index: 0; color: #0C3166; padding: 2px 10px; }" +
        '.hs-form .contour-person-tabs--static .contour-person-tabs__label::before { content: ""; position: absolute; z-index: -1; left: 0; right: 0; top: 54%; height: 12px; transform: translateY(-50%) rotate(-1.2deg); border-radius: 6px 3px 7px 2px; background: repeating-linear-gradient(115deg, rgba(255, 255, 255, 0.16) 0 3px, rgba(255, 255, 255, 0) 3px 7px), linear-gradient(90deg, rgba(215, 252, 61, 0) 0, rgba(215, 252, 61, 0.5) 7%, rgba(215, 252, 61, 0.82) 22%, rgba(215, 252, 61, 0.82) 78%, rgba(215, 252, 61, 0.5) 93%, rgba(215, 252, 61, 0) 100%); }' +
        // The negative margin puts the text back on the grid line while the
        // stroke's taper bleeds into the gutter.
        ".hs-form .contour-person-tabs--static.contour-person-tabs--label-left .contour-person-tabs__label { margin-left: -10px; }"
      : "") +
      // "You" leads the segment belonging to whoever is filling the form in,
      // as a navy badge with the highlighter lime knocked out of it — the one
      // legible way to put the lime on this white band (10.9:1, where lime as
      // text on white is 1.2:1). Right padding runs a touch short of the left
      // to absorb the trailing space uppercase letter-spacing leaves after
      // the final letter.
      ".hs-form .contour-person-tabs__heading--split { flex: 1 1 auto; justify-content: space-between; }" +
      '.hs-form .contour-person-tabs__you { background: #0C3166; color: #D7FC3D; font-size: 10px; letter-spacing: 0.08em; line-height: 1; padding: 4px 7px 4px 8px; border-radius: 999px; }' +
      // With the Guardian tab forward, the boundary between HubSpot's
      // dependent-field fieldset (holding the strip) and the guardian
      // fieldsets below it must close up so the box reads as one.
      ".hs-form .contour-person-tabbridge { margin-bottom: 0 !important; }" +
      // --- student tiles: flex children of .hs-dependent-field ----------------
      // Gaps are zeroed and the tiles widened to an exact 50% so their painted
      // backgrounds meet; the spacing the gaps provided moves into padding.
      // margin-bottom matches the guardian bottom fieldset's 30px — with the
      // Student tab forward this container ends the box, and its native
      // 1.25rem margin left less room under the box than the Guardian tab.
      ".hs-form .hs-dependent-field.contour-person-group-host { column-gap: 0 !important; row-gap: 0 !important; margin-bottom: 30px !important; }" +
      ".hs-form .contour-person-group-host > .hs_student_first_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_last_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_email.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { flex: 0 0 50% !important; box-sizing: border-box; background: transparent; margin: 0 !important; padding: 12px 24px 20px; }" +
      ".hs-form .contour-person-group-host > .hs_student_first_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_email.contour-person-card__row { border-left: 1px solid " + line + "; padding-right: 12px; }" +
      ".hs-form .contour-person-group-host > .hs_student_last_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { border-right: 1px solid " + line + "; padding-left: 12px; }" +
      ".hs-form .contour-person-card__row--student.contour-person-card__row--bottom { border-bottom: 1px solid " + line + "; }" +
      // padding-bottom rides on these two, not the shared rule above — the
      // 50%-tile rule outweighs the shared one and its 20px would win.
      ".hs-form .contour-person-group-host > .hs_student_email.contour-person-card__row--bottom { border-radius: 0 0 0 16px; padding-bottom: 24px; }" +
      ".hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row--bottom { border-radius: 0 0 16px 0; padding-bottom: 24px; }" +
      // --- guardian rows: whole top-level fieldsets ---------------------------
      // The fieldsets take the same flex geometry as the student tiles —
      // HubSpot's own form-columns-2 layout (floats, 95% inputs, field
      // margins) gave the Guardian tab different gutters and bottom padding
      // than the Student tab.
      ".hs-form fieldset.contour-person-card__row--guardian { display: flex; flex-wrap: wrap; box-sizing: border-box; background: transparent; border-left: 1px solid " + line + "; border-right: 1px solid " + line + "; margin: 0 !important; max-width: none; padding: 0; }" +
      // On the Guardian flow the fieldsets live inside the dependent host
      // (guardian segment first), where the host's flex layout would size
      // them like the 50% student tiles — each fieldset is a full row.
      ".hs-form .contour-person-group-host > fieldset.contour-person-card__row--guardian { flex: 0 0 100%; width: 100%; max-width: 100%; }" +
      ".hs-form fieldset.contour-person-card__row--guardian > .hs-form-field { float: none !important; flex: 0 0 50%; width: 50% !important; box-sizing: border-box; margin: 0 !important; padding: 12px 12px 20px 24px; }" +
      ".hs-form fieldset.contour-person-card__row--guardian > .hs-form-field + .hs-form-field { padding: 12px 24px 20px 12px; }" +
      ".hs-form fieldset.contour-person-card__row--guardian .hs-input:not([type=\"checkbox\"]):not([type=\"radio\"]):not(.contour-intl-phone__country):not(.contour-intl-phone__number) { width: 100% !important; }" +
      // HubSpot's own sheet gutters the two columns with
      // `fieldset.form-columns-2 .input { margin-right: 8px }`. On a plain
      // text field that 8px is invisible: the input is content-box, so its
      // own 2px border and 2px padding on each side put the border box back
      // out to the field's content edge. The intl-phone widget has both of
      // those zeroed, so it kept the 8px and stopped short — the right-hand
      // column's fields ended 8px inside every other field's right edge,
      // while the left-hand column stayed flush. Invisible until the
      // recognition panel ran the full width of the card and gave the eye a
      // straight edge to compare against (Amrit, 18 Sep 2026).
      //
      // The gutter is already carried by the fields' own 12px padding, so
      // the margin goes; border-box then holds every input to its field's
      // content edge without leaning on the border-and-padding coincidence.
      ".hs-form fieldset.contour-person-card__row--guardian > .hs-form-field > .input { margin-right: 0 !important; }" +
      ".hs-form fieldset.contour-person-card__row--guardian .hs-input:not([type=\"checkbox\"]):not([type=\"radio\"]):not([type=\"file\"]) { box-sizing: border-box; }" +
      // HubSpot's intl-phone widget carries a clearfix ::after; in its column
      // flex layout that pseudo-element is a flex item and adds one phantom
      // 8px gap under the number box, pushing the guardian tab's bottom
      // padding out of step with the student tab's.
      '.hs-form fieldset.contour-person-card__row--guardian .hs-fieldtype-intl-phone::after { content: none; }' +
      ".hs-form fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom { border-bottom: 1px solid " + line + "; border-radius: 0 0 16px 16px; margin-bottom: 30px !important; }" +
      ".hs-form fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom > .hs-form-field { padding-bottom: 24px; }" +
      // --- mobile: tiles stack, so side borders and the bottom edge move ------
      "@media screen and (max-width: 767px) {" +
      " .hs-form .contour-person-tabs { padding: 12px 14px; gap: 6px; }" +
      // The static bands keep the field rows' 20px mobile gutter, so the
      // badge stays on the same grid line as the labels beneath it.
      " .hs-form .contour-person-tabs--static { padding: 12px 20px; }" +
      " .hs-form button.contour-person-tab { padding: 6px 14px; font-size: 13.5px; }" +
      " .hs-form .contour-person-tabs__title { display: none; }" +
      " .hs-form .contour-person-group-host > .hs_student_first_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_last_name.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_email.contour-person-card__row, .hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { flex: 0 0 100% !important; border-left: 1px solid " + line + "; border-right: 1px solid " + line + "; padding: 10px 20px 16px; }" +
      " .hs-form fieldset.contour-person-card__row--guardian > .hs-form-field, .hs-form fieldset.contour-person-card__row--guardian > .hs-form-field + .hs-form-field { flex: 0 0 100%; width: 100% !important; padding: 10px 20px 16px; }" +
      " .hs-form fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom > .hs-form-field { padding-bottom: 16px; }" +
      " .hs-form .contour-person-group-host > .hs_student_email.contour-person-card__row--bottom { border-bottom: none; border-radius: 0; padding-bottom: 16px; }" +
      " .hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row--bottom { border-radius: 0 0 16px 16px; padding-bottom: 16px; }" +
      " .hs-form fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom > .hs-form-field { padding-bottom: 16px; }" +
      "}";
    document.head.appendChild(style);
  }
  function enhanceContactTypeIllustrations() {
    var radios = qAll(FIELD_SELECTORS.contactType);
    radios.forEach(function (radio) {
      var wrap = optionWrapper(radio);
      if (!wrap || wrap.querySelector(".contour-contact-type-illustration")) return;
      var label = wrap.querySelector("label.hs-form-radio-display");
      if (!label) return;
      var config = matchContactTypeIllustration(optionLabelText(radio));
      if (!config) return;
      var img = document.createElement("img");
      img.className = "contour-contact-type-illustration";
      img.src = config.url;
      img.alt = "";
      label.classList.add("contour-contact-type-has-illustration");
      label.insertBefore(img, label.firstChild);
    });
  }
  function subjectMatchesYearLevel(classification, yearLevelValue) {
    if (!yearLevelValue) return true;
    if (classification.yearsShown === null) return true;
    return classification.yearsShown.indexOf(yearLevelValue) !== -1;
  }
  function isProgramEligibleFromSubjects(programValue, location, yearLevel, intakeYear) {
    var subjectInputs = qAll(FIELD_SELECTORS.interestedSubjects);
    for (var i = 0; i < subjectInputs.length; i++) {
      var classification = getClassification(subjectInputs[i]);
      if (classification.program !== programValue) continue;
      if (!subjectMatchesAudience(classification)) continue;
      var matrixVerdict = subjectMatchesMatrix(classification, location, yearLevel, intakeYear);
      if (matrixVerdict === false) continue;
      if (matrixVerdict === null) {
        if (!subjectMatchesLocation(classification.state, location)) continue;
        if (!subjectMatchesYearLevel(classification, yearLevel)) continue;
      }
      if (!subjectMatchesDelivery(classification)) continue;
      if (!subjectMatchesIntake(classification, intakeYear)) continue;
      if (ucatBlockedForIntake(classification, intakeYear)) continue;
      return true;
    }
    return false;
  }
  function hasNativeRequiredMark(fieldWrap) {
    return !!fieldWrap.querySelector('label .hs-form-required:not([class*="contour-"])');
  }
  function createRequiredMarkUpdater(fieldSelectorKey, className) {
    var mark = null;
    return function (shouldShow) {
      if (!mark) {
        var field = q(FIELD_SELECTORS[fieldSelectorKey]);
        var fieldWrap = field ? fieldWrapper(field) : null;
        if (!fieldWrap) return;
        if (hasNativeRequiredMark(fieldWrap)) return;
        var label = fieldWrap.querySelector("label");
        mark = document.createElement("span");
        mark.className = "hs-form-required " + className;
        mark.textContent = "*";
        mark.style.display = "none";
        if (label) label.appendChild(mark); else fieldWrap.insertBefore(mark, fieldWrap.firstChild);
      }
      mark.style.display = shouldShow ? "" : "none";
    };
  }
  var updateProgramInterestRequiredMark = createRequiredMarkUpdater("programInterest", "contour-program-interest-required");
  var updateCampusRequiredMark = createRequiredMarkUpdater("campus", "contour-campus-required");
  var updateSubjectsRequiredMark = createRequiredMarkUpdater("interestedSubjects", "contour-subjects-required");
  // A program the interview-only year shuts (it would be offered otherwise)
  // says so on its greyed card.
  function programEligibleIgnoringInterviewOnly(programValue, location, yearLevel, intakeYear) {
    ignoreInterviewOnly = true;
    try {
      return isProgramEligibleFromSubjects(programValue, location, yearLevel, intakeYear);
    } finally {
      ignoreInterviewOnly = false;
    }
  }
  function syncIntakeClosedNote(card, text) {
    var note = card.querySelector(".contour-program-card__closed-note");
    if (!text) {
      if (note && note.parentNode) note.parentNode.removeChild(note);
      return;
    }
    if (!note) {
      note = document.createElement("span");
      note.className = "contour-program-card__closed-note";
      (card.querySelector(".contour-program-card__body") || card).appendChild(note);
    }
    if (note.textContent !== text) note.textContent = text;
  }
  function evaluateProgramInterestOptions() {
    var location = getValue(FIELD_SELECTORS.location);
    var yearLevel = getValue(FIELD_SELECTORS.yearLevel);
    var intakeYear = getValue(FIELD_SELECTORS.intakeYear);
    var options = qAll(FIELD_SELECTORS.programInterest);
    var anyEligible = false;
    var eligibleOptions = [];
    options.forEach(function (opt) {
      var programValue = opt.value;
      var eligible = !!location && !!yearLevel && !!intakeYear && isProgramEligibleFromSubjects(programValue, location, yearLevel, intakeYear);
      if (eligible) {
        anyEligible = true;
        eligibleOptions.push(opt);
      }
      var card = opt.closest(".contour-program-card");
      if (card) {
        card.classList.toggle("contour-program-card--disabled", !eligible);
        syncIntakeClosedNote(card, !eligible && intakeYearInterviewOnly(intakeYear) && programEligibleIgnoringInterviewOnly(programValue, location, yearLevel, intakeYear) ? intakeYear + " intake closed" : "");
      }
      if (!eligible) setCheckboxChecked(opt, false);
      opt.disabled = !eligible;
    });
    var anyChecked = options.some(function (opt) {
      return opt.checked;
    });
    if (featureEnabled("autoSelectAllPrograms") && !programCardsTouched && eligibleOptions.length > 0) {
      // Programmatic ticks, so the change handler below does not read them
      // as the visitor's own and lock the defaults in. Each click rebuilds
      // the subject list and the nudge row through the ordinary handlers.
      eligibleOptions.forEach(function (opt) {
        if (!opt.checked) setCheckboxChecked(opt, true);
      });
      anyChecked = true;
    }
    if (featureEnabled("autoSelectSingleProgram") && eligibleOptions.length === 1 && !anyChecked) {
      setCheckboxChecked(eligibleOptions[0], true);
      // The form just answered a question on the visitor's behalf, which the
      // section machinery would otherwise read as "they have moved on" — the
      // Academic Details card folds, the page reflows, and the caret is left
      // wherever the fold put it. Instead the handover is made explicit:
      // Programs is pinned open, and focus lands on its first subject, which
      // is the thing they actually still have to answer (Amrit, 23 Aug).
      handleAutoSelectedProgram();
    }
    showFieldWrapper(q(FIELD_SELECTORS.programInterest));
    updateProgramInterestLocationHint(!location || !yearLevel || !intakeYear);
    updateProgramInterestRequiredMark(anyEligible);
    updateNoProgramsAvailableMessage(location, yearLevel, intakeYear, anyEligible);
    renderProgramNudge();
  }
  // True once the visitor ticks or unticks a program card themselves (a
  // trusted change outside a programmatic edit, or the nudge row's button).
  // From then on the eligible set may change but nothing is ticked for them.
  var programCardsTouched = false;
  var autoProgramHandoffDone = false;
  function handleAutoSelectedProgram() {
    if (autoProgramHandoffDone) return;
    autoProgramHandoffDone = true;
    if (!sectionFlowActive() || isInternalMode()) return;
    lastInteractedSectionId = "programs";
    sectionBoxManualOpen.programs = true;
    delete sectionBoxManualCollapsed.programs;
    scheduleSectionEval();
    // The subject list is rebuilt from the program that was just ticked, and
    // the matrix filters it a beat later still, so the handover is retried
    // until there is something to hand over to.
    handOverToSubjects(14);
  }
  // The caret cannot stay on the program the form ticked itself: Space is a
  // scroll reflex, and on a checked checkbox it unticks the only program the
  // student is eligible for. So focus moves to the first subject — the thing
  // they actually still have to answer — as soon as there is one to move to.
  //
  // "There is one" means an option that is on screen: the matrix hides the
  // options that do not apply, and a hidden option cannot take focus, so
  // focus() on one silently does nothing and the caret stays on the
  // checkbox. Hence the visibility test on the option's own row, and the
  // check afterwards that the caret really did land (Amrit, 23 Aug).
  function isTypingInTextField() {
    var el = document.activeElement;
    if (!el || !formRoot || !formRoot.contains(el)) return false;
    if (el.tagName === "TEXTAREA") return true;
    if (el.tagName !== "INPUT") return false;
    return el.type !== "checkbox" && el.type !== "radio" && el.type !== "submit" && el.type !== "button";
  }
  function firstVisibleSubjectOption() {
    var options = qAll(FIELD_SELECTORS.interestedSubjects);
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      if (opt.disabled || !opt.isConnected) continue;
      var row = opt.closest("li") || opt;
      if (row.getClientRects && row.getClientRects().length === 0) continue;
      if (!isFieldWrapVisible(fieldWrapper(opt))) continue;
      return opt;
    }
    return null;
  }
  function handOverToSubjects(tries) {
    if (tries <= 0) return;
    setTimeout(function () {
      // Mid-word in a box of their own: the caret is theirs. This is how the
      // hand-over used to fold Academic Details out from under someone still
      // typing their school name.
      if (isTypingInTextField()) return;
      var subject = firstVisibleSubjectOption();
      if (!subject) {
        handOverToSubjects(tries - 1);
        return;
      }
      // The option itself, not the group around it: HubSpot's embed moves
      // focus from a field wrapper onto its first control anyway, and the
      // option carries a visible focus ring. Space on a subject ticks a
      // subject — the thing being asked for, and visibly undoable — where
      // Space on the auto-ticked program silently removed it.
      focusQuietly(subject);
      if (document.activeElement !== subject) {
        handOverToSubjects(tries - 1);
        return;
      }
      var target = subject.closest("li") || subject;
      if (prefersReducedMotion() || !target.scrollIntoView) return;
      noteIntentionalScroll();
      target.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 220);
  }
  function ensureProgramInterestLocationHint() {
    var existing = formRoot.querySelector("#contour-program-interest-location-hint");
    if (existing) return existing;
    var programField = q(FIELD_SELECTORS.programInterest);
    var fieldWrap = programField ? fieldWrapper(programField) : null;
    if (!fieldWrap) return null;
    var hint = document.createElement("p");
    hint.id = "contour-program-interest-location-hint";
    hint.className = "contour-program-interest-location-hint";
    hint.textContent = "Select your location, year level, and intake year to see available programs";
    var label = fieldWrap.querySelector("label");
    if (label && label.parentNode) {
      label.parentNode.insertBefore(hint, label.nextSibling);
    } else {
      fieldWrap.insertBefore(hint, fieldWrap.firstChild);
    }
    return hint;
  }
  function updateProgramInterestLocationHint(shouldShow) {
    var hint = ensureProgramInterestLocationHint();
    if (!hint) return;
    hint.style.display = shouldShow ? "" : "none";
  }
  function ensureNoProgramsMessage() {
    var existing = formRoot.querySelector("#contour-no-programs-message");
    if (existing) return existing;
    var container = document.createElement("div");
    container.id = "contour-no-programs-message";
    container.className = "contour-no-programs-message";
    container.style.display = "none";
    var text = document.createElement("p");
    text.className = "contour-no-programs-message__text";
    container.appendChild(text);
    var programField = q(FIELD_SELECTORS.programInterest);
    var fieldWrap = programField ? fieldWrapper(programField) : null;
    if (fieldWrap && fieldWrap.parentNode) {
      fieldWrap.parentNode.insertBefore(container, fieldWrap.nextSibling);
    } else if (formRoot) {
      formRoot.appendChild(container);
    }
    var waitlistField = q(FIELD_SELECTORS.noProgramWaitlist);
    var waitlistWrap = waitlistField ? fieldWrapper(waitlistField) : null;
    if (waitlistWrap) container.appendChild(waitlistWrap);
    return container;
  }
  function getNoProgramsMessageText(location, yearLevel, intakeYear) {
    var DEFAULT_MESSAGE = "We don't currently offer any programs for your location and year level, join the waitlist to be notified when new programs become available";
    if (intakeYear !== "2026") return DEFAULT_MESSAGE;
    var programValues = qAll(FIELD_SELECTORS.programInterest).map(function (opt) {
      return opt.value;
    });
    var wouldBeEligibleFor2027 = programValues.some(function (programValue) {
      return isProgramEligibleFromSubjects(programValue, location, yearLevel, "2027");
    });
    if (wouldBeEligibleFor2027) {
      return "We don't currently offer any programs for your location and year level in 2026, update your intake year to 2027 to see more options";
    }
    return DEFAULT_MESSAGE;
  }
  function updateNoProgramsAvailableMessage(location, yearLevel, intakeYear, anyEligible) {
    var shouldShow = !!location && !!yearLevel && !!intakeYear && !anyEligible;
    var message = ensureNoProgramsMessage();
    message.style.display = shouldShow ? "" : "none";
    if (shouldShow) {
      var textEl = message.querySelector(".contour-no-programs-message__text");
      if (textEl) textEl.textContent = getNoProgramsMessageText(location, yearLevel, intakeYear);
    } else {
      var waitlistField = q(FIELD_SELECTORS.noProgramWaitlist);
      setCheckboxChecked(waitlistField, false);
    }
  }
  /* =========================================================
     PROGRAM NUDGE
     -----------------------------------------------------------
     One row per program that is eligible for the visitor's location, year
     level and intake year but not ticked, shown only once at least one
     program IS ticked. Zero ticked belongs to the required-field error;
     every eligible program ticked leaves nothing to suggest. Each row is a
     sentence in the brand's voice and a "Show subjects" button that ticks
     the card through its own click, so the change handlers, the section
     flow and the draft cache all see an ordinary user pick.

     Sits directly under the card list, above the coverage error, inside
     the program field's wrap. Pre-fill links land here too: a record that
     already holds one program gets the same suggestion for the others.
     ========================================================= */
  var PROGRAM_NUDGE_COPY = {
    Education: "We also offer high school tutoring for your location.",
    MedPrep: "We also offer med school entry prep (UCAT & interview) for your location.",
    TestPrep: "We also offer selective & scholarship school entry prep for your location."
  };
  // Button label names the brand the way its wordmark does (Amrit, 21 Sep 2026).
  var PROGRAM_NUDGE_CTA = {
    Education: "View Education subjects",
    MedPrep: "View MedPrep subjects",
    TestPrep: "View TestPrep subjects"
  };
  // Row prefix: open book, stroke in currentColor, sized for the 30px badge
  // so it weighs the same as the button at the row's other end.
  var PROGRAM_NUDGE_ROW_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 6.5C10.5 5.3 8.6 4.8 6.5 4.8H3v13.7h3.5c2.1 0 4 .5 5.5 1.7 1.5-1.2 3.4-1.7 5.5-1.7H21V4.8h-3.5c-2.1 0-4 .5-5.5 1.7z"/><path d="M12 6.5v13.7"/></svg>';
  function injectProgramNudgeStyles() {
    if (document.getElementById("contour-program-nudge-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-program-nudge-styles";
    style.textContent = "" +
      // Same voice as the school "not found" hint: soft blue field with a
      // blue outline, navy text, 14px semibold (a step up from the hint's
      // 13px so it holds its own beside the 30px badge and the button). A grey field was tried and
      // put back — it read as disabled next to the cards (Amrit, 21 Sep
      // 2026). 12px above matches the coverage error's clearance from the
      // card row.
      ".hs-form .contour-program-nudge { display: flex; flex-direction: column; gap: 8px; margin: 12px 0 0; padding: 10px 12px; border: 1px solid #cfe0ff; border-radius: 10px; background: #F2F7FF; color: #0C3166; }" +
      ".hs-form .contour-program-nudge__row { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 14px; line-height: 1.45; font-weight: 600; }" +
      // Badge in the selected card's blue with a navy ring, holding a white
      // book glyph — "there are subjects here", not "information".
      ".hs-form .contour-program-nudge__icon { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: #005FCC; color: #FFFFFF; box-shadow: inset 0 0 0 1.5px #0C3166; }" +
      ".hs-form .contour-program-nudge__icon svg { display: block; }" +
      // Basis 0, not auto: when the row wraps on a phone the sentence must
      // shrink to fit beside the disc instead of dropping under it.
      ".hs-form .contour-program-nudge__text { flex: 1 1 0%; min-width: 0; }" +
      // Solid navy pill with a white label — the email recognition panel's
      // navy "switch" button, so the two navy CTAs on the form move the same
      // way: hover lightens it a step, lifts it 1px and puts a soft glow
      // under it; press settles it; keyboard focus gets the panel's ring.
      // A blue fill with a navy outline that flooded in on hover was tried
      // and put back — it read as a twin of the badge (Amrit, 21 Sep 2026).
      ".hs-form .contour-program-nudge__button { flex: 0 0 auto; display: inline-flex; align-items: center; appearance: none; -webkit-appearance: none; margin: 0; border: 0; border-radius: 999px; background: #0C3166; color: #FFFFFF; padding: 8px 16px; font: inherit; font-size: 13px; font-weight: 600; line-height: 1.3; white-space: nowrap; cursor: pointer; transition: background-color .15s ease, transform .15s ease, box-shadow .15s ease; }" +
      ".hs-form .contour-program-nudge__button:hover { background: #164C93; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(12,49,102,0.22); }" +
      ".hs-form .contour-program-nudge__button:active { transform: translateY(0); box-shadow: 0 1px 4px rgba(12,49,102,0.20); }" +
      ".hs-form .contour-program-nudge__button:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12,49,102,0.30); }" +
      // Narrow phones: the sentence keeps the icon beside it, the button
      // drops to its own line under the text.
      "@media (max-width: 480px) { .hs-form .contour-program-nudge__row { flex-wrap: wrap; } .hs-form .contour-program-nudge__button { flex-basis: 100%; justify-content: center; } }";
    document.head.appendChild(style);
  }
  function ensureProgramNudge() {
    var existing = formRoot.querySelector("#contour-program-nudge");
    if (existing) return existing;
    var first = q(FIELD_SELECTORS.programInterest);
    var fieldWrap = first ? fieldWrapper(first) : null;
    if (!fieldWrap) return null;
    injectProgramNudgeStyles();
    var box = document.createElement("div");
    box.id = "contour-program-nudge";
    box.className = "contour-program-nudge";
    box.style.display = "none";
    box.setAttribute("aria-label", "Other programs available to you");
    // Under the card list itself, not appended to the wrap: the coverage
    // error is appended there at init and must stay below this.
    var cardList = first.closest("ul") || first.closest(".contour-program-card-list");
    if (cardList && cardList.parentNode) cardList.parentNode.insertBefore(box, cardList.nextSibling);
    else fieldWrap.appendChild(box);
    return box;
  }
  function renderProgramNudge() {
    if (!featureEnabled("programNudge")) return;
    var box = ensureProgramNudge();
    if (!box) return;
    var options = qAll(FIELD_SELECTORS.programInterest);
    var anyChecked = options.some(function (opt) {
      return opt.checked;
    });
    var missing = anyChecked ? options.filter(function (opt) {
      return !opt.checked && !opt.disabled && PROGRAM_NUDGE_COPY[opt.value];
    }) : [];
    while (box.firstChild) box.removeChild(box.firstChild);
    if (missing.length === 0) {
      box.style.display = "none";
      return;
    }
    missing.forEach(function (opt) {
      var row = document.createElement("p");
      row.className = "contour-program-nudge__row";
      row.setAttribute("data-program", opt.value);
      var icon = document.createElement("span");
      icon.className = "contour-program-nudge__icon";
      icon.setAttribute("aria-hidden", "true");
      icon.innerHTML = PROGRAM_NUDGE_ROW_ICON;
      row.appendChild(icon);
      var text = document.createElement("span");
      text.className = "contour-program-nudge__text";
      text.textContent = PROGRAM_NUDGE_COPY[opt.value];
      row.appendChild(text);
      var button = document.createElement("button");
      button.type = "button";
      button.className = "contour-program-nudge__button";
      button.textContent = PROGRAM_NUDGE_CTA[opt.value] || "View subjects";
      button.setAttribute("aria-label", "Show " + (PROGRAM_DISPLAY_NAMES[opt.value] || opt.value) + " subjects");
      button.addEventListener("click", function () {
        if (opt.checked || opt.disabled) return;
        // The visitor's own choice, so not wrapped as a programmatic edit —
        // the section flow and the draft cache should treat it as a tick on
        // the card. click() rather than a checked= write so the change
        // handlers that rebuild the subject list run.
        clickWithoutMovingPage(opt);
      });
      row.appendChild(button);
      box.appendChild(row);
    });
    box.style.display = "";
  }
  var YEAR_13_LOCATIONS = ["United Kingdom", "New Zealand", "Overseas"];
  function evaluateYearLevelOptions() {
    var select = q(FIELD_SELECTORS.yearLevel);
    if (!select) return;
    var location = getValue(FIELD_SELECTORS.location);
    var intakeYear = getValue(FIELD_SELECTORS.intakeYear);
    var year13Eligible = YEAR_13_LOCATIONS.indexOf(location) !== -1;
    // Year 5 has no 2026 offering publicly, but internal test rounds need it
    // selectable so a test:true Year 5 subject can be reached in either intake.
    var year5Blocked = intakeYear === "2026" && !isInternalMode();
    // Queensland has no Year 5 program in either intake, so a Year 5 there could only reach the "no programs" opt-in,
    // which sends nothing: the option is hidden, as Year 13 is outside its countries (Amitav, 15 Oct 2026).
    var year5Hidden = location === "QLD";
    Array.prototype.forEach.call(select.options, function (opt) {
      if (opt.value === "Year 13") {
        opt.hidden = !year13Eligible;
        opt.disabled = !year13Eligible;
        return;
      }
      if (opt.value === "Year 5") {
        if (!opt.hasAttribute("data-original-text")) {
          opt.setAttribute("data-original-text", opt.textContent);
        }
        var originalText = opt.getAttribute("data-original-text");
        opt.hidden = year5Hidden;
        opt.disabled = year5Blocked || year5Hidden;
        opt.textContent = year5Blocked ? originalText + " - Subjects coming in 2027" : originalText;
      }
    });
    if (!year13Eligible && select.value === "Year 13") {
      select.value = "";
      select.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    }
    if ((year5Blocked || year5Hidden) && select.value === "Year 5") {
      select.value = "";
      select.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    }
  }
  var subjectClassificationCache = new WeakMap;
  var updateSchoolRequiredMark = createRequiredMarkUpdater("schoolText", "contour-school-required");
  /* HubSpot marks school_text required in the form definition, and its own
     validator judges that on the value alone — a wrapper this file has set to
     display:none is still a required field it will not let past. So from
     United Kingdom, New Zealand and Overseas, where the question is never
     asked, the form could not be submitted at all: HubSpot answered every
     attempt with "Please complete all required fields." over a field nobody
     could see, and our own summary stayed quiet because the gate reads a
     hidden field as absent, so there was nothing to click and nothing naming
     the problem (Luke, 2 Sep 2026).

     Stripping the `required` attribute and detaching the input were both
     tried against the live form first: HubSpot validates from its own field
     metadata and blocks either way. A value is the only thing it accepts, so
     the submit sweep writes a placeholder into the box.

     Written at submit rather than when the field is hidden, so it never
     reaches the draft, the completeness tests or the summary — it exists only
     in the payload — and cleared again the moment the question comes back. */
  var SCHOOL_NOT_ASKED_VALUE = "Not Applicable";
  function schoolFieldIsAsked() {
    var input = q(FIELD_SELECTORS.schoolText);
    var wrap = input ? fieldWrapper(input) : null;
    return !!wrap && wrap.style.display !== "none";
  }
  function fillUnaskedSchoolForSubmit() {
    var input = q(FIELD_SELECTORS.schoolText);
    if (!input || schoolFieldIsAsked()) return;
    if ((input.value || "").trim() !== "") return;
    asProgrammaticEdit(function () {
      setHiddenValue(FIELD_SELECTORS.schoolText, SCHOOL_NOT_ASKED_VALUE);
    });
  }
  function evaluateSchoolFieldVisibility() {
    var input = q(FIELD_SELECTORS.schoolText);
    if (!input) return;
    var location = getValue(FIELD_SELECTORS.location);
    var shouldHide = YEAR_13_LOCATIONS.indexOf(location) !== -1;
    toggleFieldWrapper(input, !shouldHide);
    updateSchoolRequiredMark(!shouldHide);
    if (shouldHide) setSchoolNotFoundHint(false);
    if (shouldHide) {
      var codeInput = q(FIELD_SELECTORS.schoolCode);
      var acaraInput = q(FIELD_SELECTORS.acaraId);
      if (input.value) setHiddenValue(FIELD_SELECTORS.schoolText, "");
      if (codeInput && codeInput.value) setHiddenValue(FIELD_SELECTORS.schoolCode, "");
      if (acaraInput && acaraInput.value) setHiddenValue(FIELD_SELECTORS.acaraId, "");
      if (getValue(FIELD_SELECTORS.lmsSchoolId)) setHiddenValue(FIELD_SELECTORS.lmsSchoolId, "");
    } else if (input.value === SCHOOL_NOT_ASKED_VALUE) {
      // The placeholder only ever stood in for a question that was not asked.
      // A blocked submit followed by a move back to an Australian state must
      // not leave it sitting in a box the student is now being asked to fill.
      asProgrammaticEdit(function () {
        setHiddenValue(FIELD_SELECTORS.schoolText, "");
      });
    }
  }
  function setFieldLabelText(fieldSelectorKey, text) {
    var field = q(FIELD_SELECTORS[fieldSelectorKey]);
    var wrap = field ? fieldWrapper(field) : null;
    if (!wrap) return;
    var label = wrap.querySelector("label");
    if (!label) return;
    var spans = label.querySelectorAll("span");
    for (var i = 0; i < spans.length; i++) {
      if (!/hs-form-required/.test(spans[i].className)) {
        spans[i].textContent = text;
        return;
      }
    }
    var node = label.firstChild;
    while (node && node.nodeType !== 3) node = node.nextSibling;
    if (node) node.nodeValue = text; else label.insertBefore(document.createTextNode(text), label.firstChild);
  }
  var lastIntakeForYearLevel = null;
  function evaluateIntakeYearDependents() {
    var intake = getValue(FIELD_SELECTORS.intakeYear);
    var yearSelect = q(FIELD_SELECTORS.yearLevel);
    if (yearSelect) {
      yearSelect.disabled = !intake;
      // The answer means "year level in <intake year>" — switching intake
      // (2026 <-> 2027) invalidates it, so force a re-selection.
      var intakeSwitched = !!intake && !!lastIntakeForYearLevel && intake !== lastIntakeForYearLevel;
      if ((!intake || intakeSwitched) && yearSelect.value) {
        yearSelect.value = "";
        yearSelect.dispatchEvent(new Event("change", {
          bubbles: true
        }));
      }
      setFieldLabelText("yearLevel", intake ? "Year level in " + intake : "Current Year Level");
    }
    lastIntakeForYearLevel = intake || null;
    setDisabledHint(yearSelect, intake ? "" : "Pick the year you are interested in tutoring for first.");
    syncIntakeYearGate();
    var schoolInput = q(FIELD_SELECTORS.schoolText);
    if (schoolInput) {
      var location = getValue(FIELD_SELECTORS.location);
      schoolInput.disabled = !intake || !location;
      setDisabledHint(schoolInput, schoolInput.disabled ? "Pick your location and intake year first." : "");
      updateSchoolFieldGraduateMode();
    }
  }
  // Graduated students are asked for their university, not their old high
  // school (Ramodh via Amitav, 18 Aug 2026) — grad classes are split by uni
  // vs gap year. Two quick answers, "Gap Year" and "Not In University", are
  // offered as helper-text links and pinned at the top of the suggestion
  // list. Everything reverts when the year level changes away from
  // Graduated.
  var GRAD_QUICK_VALUE = "Gap Year/Not in University";
  // Older split values, cleared on year-level change like the current one.
  var GRAD_QUICK_LEGACY_VALUES = [GRAD_QUICK_VALUE, "Gap Year", "Not In University", "Gap Year / Not at Uni"];
  function isGraduatedSelected() {
    return getValue(FIELD_SELECTORS.yearLevel) === "Graduated";
  }
  function isUniversityEntry(school) {
    return school.type === "University";
  }
  // Set by enhanceSchoolSearch so quick-fill goes through the combobox's own
  // selectSchool() — the exact event sequence (input + change) that clears
  // HubSpot's native "Please complete this required field" error. A bare
  // value write + change event leaves that error stuck.
  var schoolQuickFillHook = null;
  function fillSchoolQuickOption(value) {
    if (schoolQuickFillHook) {
      schoolQuickFillHook(value);
      return;
    }
    var schoolInput = q(FIELD_SELECTORS.schoolText);
    if (!schoolInput) return;
    schoolInput.value = value;
    schoolInput.dispatchEvent(new Event("input", {
      bubbles: true
    }));
    schoolInput.dispatchEvent(new Event("change", {
      bubbles: true
    }));
    var codeInput = q(FIELD_SELECTORS.schoolCode);
    var acaraInput = q(FIELD_SELECTORS.acaraId);
    if (codeInput && codeInput.value) setHiddenValue(FIELD_SELECTORS.schoolCode, "");
    if (acaraInput && acaraInput.value) setHiddenValue(FIELD_SELECTORS.acaraId, "");
    if (getValue(FIELD_SELECTORS.lmsSchoolId)) setHiddenValue(FIELD_SELECTORS.lmsSchoolId, "");
  }
  // HubSpot's shipped helper text is replaced wholesale with this shorter copy
  // (Angad): one instruction up front, and the "can't find it" advice moves to
  // the not-found hint below the input so it appears exactly when relevant.
  var schoolDescDefault = "Type your school's full name.";
  function schoolNoun() {
    return isGraduatedSelected() ? "university" : "school";
  }
  function schoolTypeMoreHint() {
    return "Keep typing to see your " + schoolNoun() + ".";
  }
  function schoolNotFoundHint() {
    return "Can't find it? Leave the full name as you've typed it and continue.";
  }
  /* Moving the year level to or from Graduated changes which question the
     field asks. An answer to the old question must not sit under the new
     label: a high school under "Current University" reads as answered, folds
     the section behind a tick and submits as the student's university
     (Amrit, 11 Sep 2026).

     Only an answer that can be *proved* to belong to the other side is
     cleared — one found in the list whose type is on the wrong side of the
     switch. Free text nobody can match is left alone: it is as likely to be a
     small university the list is missing as it is a school, and wiping what
     someone typed on an unrelated change is the worse failure. A prefill-
     locked field is left alone too; it is not the student's to answer. */
  function clearSchoolAnswerIfWrongMode() {
    var input = q(FIELD_SELECTORS.schoolText);
    if (!input || input.classList.contains("contour-prefill-locked")) return;
    var typed = (input.value || "").trim();
    if (typed === "" || GRAD_QUICK_LEGACY_VALUES.indexOf(typed) !== -1) return;
    loadSchoolList().then(function (list) {
      // Re-read at resolve time: the fetch may outlast the switch that started it.
      var wantUniversity = isGraduatedSelected();
      var current = q(FIELD_SELECTORS.schoolText);
      if (!current || (current.value || "").trim() !== typed) return;
      var acara = getValue(FIELD_SELECTORS.acaraId);
      var lowered = typed.toLowerCase();
      var match = null;
      for (var i = 0; i < list.length; i++) {
        var entry = list[i];
        if (acara ? entry.acara_id === acara : entry.name.toLowerCase() === lowered) {
          match = entry;
          break;
        }
      }
      if (!match || isUniversityEntry(match) === wantUniversity) return;
      asProgrammaticEdit(function () {
        setHiddenValue(FIELD_SELECTORS.schoolText, "");
        setHiddenValue(FIELD_SELECTORS.schoolCode, "");
        setHiddenValue(FIELD_SELECTORS.acaraId, "");
        setHiddenValue(FIELD_SELECTORS.lmsSchoolId, "");
      });
      setSchoolNotFoundHint(false);
    });
  }
  function updateSchoolFieldGraduateMode() {
    var input = q(FIELD_SELECTORS.schoolText);
    if (!input) return;
    var wrap = fieldWrapper(input);
    if (!wrap) return;
    var isGraduated = isGraduatedSelected();
    var intake = getValue(FIELD_SELECTORS.intakeYear);
    clearSchoolAnswerIfWrongMode();
    setFieldLabelText("schoolText", isGraduated ? (intake ? "University in " + intake : "Current University") : intake ? "School in " + intake : "Current School");
    var desc = wrap.querySelector(".hs-field-desc");
    if (!desc) return;
    if (!isGraduated) {
      desc.textContent = schoolDescDefault;
      if (GRAD_QUICK_LEGACY_VALUES.indexOf(input.value) !== -1) {
        // A gap-year/not-in-uni answer only makes sense for Graduated —
        // clear it so a school gets entered instead.
        input.value = "";
        input.dispatchEvent(new Event("change", {
          bubbles: true
        }));
      }
      return;
    }
    if (!document.getElementById("contour-grad-quick-styles")) {
      var style = document.createElement("style");
      style.id = "contour-grad-quick-styles";
      style.textContent = ".hs-form .contour-grad-quick-link { color: #0C3166; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }" +
        ".hs-form .contour-grad-quick-link:hover { color: #3478F7; }";
      document.head.appendChild(style);
    }
    // Rebuilt each pass (idempotent): plain text with the single quick
    // answer hyperlinked — clicking it fills the field.
    desc.textContent = "";
    desc.appendChild(document.createTextNode("Start typing your university name. Taking a gap year or not at university? Select "));
    var link = document.createElement("a");
    link.className = "contour-grad-quick-link";
    link.setAttribute("role", "button");
    link.setAttribute("tabindex", "0");
    link.textContent = GRAD_QUICK_VALUE;
    link.addEventListener("click", function (e) {
      e.preventDefault();
      fillSchoolQuickOption(GRAD_QUICK_VALUE);
    });
    link.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fillSchoolQuickOption(GRAD_QUICK_VALUE);
      }
    });
    desc.appendChild(link);
    desc.appendChild(document.createTextNode("."));
  }
  function injectDisabledFieldStyles() {
    if (document.getElementById("contour-disabled-field-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-disabled-field-styles";
    style.textContent = ".hs-form select:disabled, .hs-form input:disabled, .hs-form input.contour-prefill-locked[readonly] { opacity: 0.55; background-color: #f1f0ec; cursor: not-allowed; }" + ".hs-form select.contour-prefill-locked { opacity: 0.55; background-color: #f1f0ec; cursor: not-allowed; pointer-events: none; }" + ".contour-prefill-banner { display: flex; align-items: flex-start; gap: 14px; margin: 0 0 24px; padding: 18px 22px; border: 1px solid rgba(12, 49, 102, 0.12); border-radius: 16px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(12, 49, 102, 0.06); }" + ".contour-prefill-banner__badge { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid #0C3166; border-radius: 50%; background: #007AFF; color: #FFFFFF; font-size: 15px; font-weight: 700; }" + ".contour-prefill-banner__content { flex: 1; min-width: 0; }" + ".contour-prefill-banner__title { margin: 0 0 2px; font-size: 15px; font-weight: 700; color: #0C3166; }" + ".contour-prefill-banner__text { margin: 0 0 8px; font-size: 13.5px; line-height: 1.45; color: #6b7280; }" + ".contour-prefill-banner__reset { display: inline-block; font-size: 13px; font-weight: 600; color: #0C3166; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }" + ".contour-prefill-banner__reset:hover { color: #0540F2; }" + ".contour-subject-summary { margin: 24px 0; padding: 20px 22px; border: 1px solid rgba(12, 49, 102, 0.12); border-radius: 16px; background: #FFF9F1; box-shadow: 0 1px 3px rgba(12, 49, 102, 0.06); }" + ".contour-subject-summary__heading { font-size: 15px; font-weight: 700; color: #0C3166; margin-bottom: 14px; }" + ".contour-subject-summary__grid { display: flex; flex-wrap: wrap; gap: 24px; }" + ".contour-subject-summary__col { flex: 1 1 180px; min-width: 160px; }" + ".contour-subject-summary__col-title { font-weight: " + headerFontWeight(700, 600) + "; " + headerCapsCss(11, "0.08em") + " color: #6b7280; margin-bottom: 8px; }" + ".contour-subject-summary__chips { display: flex; flex-wrap: wrap; gap: 6px; }" + ".contour-subject-chip { display: inline-block; padding: 5px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600; line-height: 1.3; }" + ".contour-subject-chip--navy { background: #092749; color: #FFFFFF; }" + ".contour-subject-chip--lime { background: #D7FC3D; color: #0C3166; }" + ".contour-subject-chip--blue { background: #007AFF; color: #FFFFFF; }" + ".contour-ucat-intake-note { margin: 24px 0; }" + ".contour-welcome-consultation__waitlist-note { margin: 0; padding: 14px 18px; border: 1px solid #f0d9a6; border-radius: 12px; background: #FFF3D6; color: #8a5a00; font-size: 14px; line-height: 1.5; font-weight: 600; }" + ".contour-form-loader { display: flex; flex-direction: column; align-items: center; padding: 60px 0; }" + ".contour-form-loader__spinner { width: 36px; height: 36px; border: 4px solid #e3e0d8; border-top-color: #1a1a2e; border-radius: 50%; animation: contour-spin 0.8s linear infinite; }" + "@keyframes contour-spin { to { transform: rotate(360deg); } }" + ".contour-form-loader__text { margin-top: 12px; font-size: 14px; }";
    document.head.appendChild(style);
  }
  function getClassification(inputEl) {
    if (subjectClassificationCache.has(inputEl)) {
      return subjectClassificationCache.get(inputEl);
    }
    var structuredParsed = parseStructuredSubjectValue(inputEl.value);
    var classification;
    if (structuredParsed) {
      classification = classificationFromStructuredValue(structuredParsed);
    } else {
      console.warn('Contour Form 1 logic: subject option "' + optionLabelText(inputEl) + '" has no valid structured value — always shown until fixed.');
      classification = {
        program: null,
        state: null,
        category: "Other",
        yearsShown: null,
        delivery: "Term",
        intake: null,
        test: false,
        code: null,
        subject: null,
        structured: false
      };
    }
    subjectClassificationCache.set(inputEl, classification);
    return classification;
  }
  var categoryHeaderMap = {};
  function hideInterestedSubjectsFieldLabel() {
    // The "Interested Subjects *" field label is not rendered at all
    // (Amitav's request) — the category headers underneath carry the
    // structure. Injected CSS survives HubSpot re-renders; the inline hide
    // covers wrappers without the hs_<fieldname> class.
    if (!document.getElementById("contour-subjects-label-styles")) {
      var style = document.createElement("style");
      style.id = "contour-subjects-label-styles";
      style.textContent = ".hs-form .hs_web_form__interested_subject > label { display: none; }";
      document.head.appendChild(style);
    }
    var field = q(FIELD_SELECTORS.interestedSubjects);
    var wrap = field ? fieldWrapper(field) : null;
    var label = wrap ? wrap.querySelector("label") : null;
    if (label) label.style.display = "none";
  }
  function enhanceInterestedSubjectsCategories() {
    hideInterestedSubjectsFieldLabel();
    var checkboxes = qAll(FIELD_SELECTORS.interestedSubjects);
    if (checkboxes.length === 0) return;
    var firstWrapper = optionWrapper(checkboxes[0]);
    var listParent = firstWrapper ? firstWrapper.parentNode : null;
    if (!listParent) return;
    var buckets = {};
    checkboxes.forEach(function (inputEl) {
      var classification = getClassification(inputEl);
      var category = classification.category || "Other";
      if (!buckets[category]) buckets[category] = [];
      buckets[category].push(optionWrapper(inputEl));
    });
    // Subject ordering (Amitav + Amrit, 18 Aug 2026): same subjects club
    // together and everything runs in descending level order. Each option is
    // ranked by the highest year in its structured year list (+0.5 for 3/4
    // codes so 3/4 always beats 1/2 at the same year); options group by
    // their structured subject name; groups sort by their best rank, items
    // descend within the group, and all ties keep HubSpot order. Renders
    // e.g. Methods 3/4, Methods 1/2, Specialist 3/4, Specialist 1/2,
    // Year 10 Maths — and HSC/Prelim or QCE (Year 12)/(Year 11) pairs
    // side by side in the two-column grid. MedPrep keeps its own explicit
    // order below.
    function subjectLevelRank(input) {
      var classification = getClassification(input);
      var rank = 0;
      if (classification.yearsShown) {
        for (var i = 0; i < classification.yearsShown.length; i++) {
          var label = classification.yearsShown[i];
          var year = label === "Graduated" ? 13 : parseInt(label.replace("Year ", ""), 10);
          if (year > rank) rank = year;
        }
      }
      if (classification.code && /34$/.test(classification.code)) rank += 0.5;
      return rank;
    }
    // Only senior sequence codes club by subject name — the 1/2 & 3/4 pairs
    // (VCE/QCE) and the Prelim/HSC pairs (NSW) are the same subject taught
    // across two years, so they belong side by side. Junior year-level codes
    // share a structured subject with their senior sequence (VIC-EN10 and
    // VCE-EN12/34 are all subject:English), and clubbing them lifted Year 10
    // English up to the VCE English group's rank — it rendered above VCE
    // English Language. Junior options therefore group alone and sort purely
    // on their own year rank.
    function isSeniorSequenceCode(code) {
      if (!code) return false;
      return /(?:12|34)$/.test(code) || /^(?:HSC|PRE)-/.test(code);
    }
    function subjectGroupKey(classification, index) {
      if (!classification || !classification.subject) return "#" + index;
      if (isSeniorSequenceCode(classification.code)) return classification.subject;
      return classification.subject + "|" + (classification.code || index);
    }
    Object.keys(buckets).forEach(function (category) {
      if (category === "MedPrep") return;
      var entries = buckets[category].map(function (li, index) {
        var input = li ? li.querySelector("input") : null;
        var classification = input ? getClassification(input) : null;
        return {
          li: li,
          index: index,
          rank: input ? subjectLevelRank(input) : 0,
          group: subjectGroupKey(classification, index)
        };
      });
      var groupRank = {};
      var groupFirst = {};
      entries.forEach(function (entry) {
        if (!(entry.group in groupRank) || entry.rank > groupRank[entry.group]) groupRank[entry.group] = entry.rank;
        if (!(entry.group in groupFirst)) groupFirst[entry.group] = entry.index;
      });
      entries.sort(function (a, b) {
        if (groupRank[a.group] !== groupRank[b.group]) return groupRank[b.group] - groupRank[a.group];
        if (groupFirst[a.group] !== groupFirst[b.group]) return groupFirst[a.group] - groupFirst[b.group];
        if (a.rank !== b.rank) return b.rank - a.rank;
        return a.index - b.index;
      });
      buckets[category] = entries.map(function (entry) {
        return entry.li;
      });
    });
    // Med School Entry list order is UCAT, then Medical & Dental Interviews,
    // then GAMSAT (Nick's request) — HubSpot serves them roughly reversed.
    // Rank sort keeps unknown future codes between Interviews and GAMSAT.
    if (buckets.MedPrep) {
      var medRank = function (li) {
        var input = li ? li.querySelector("input") : null;
        if (!input) return 2;
        var classification = getClassification(input);
        if (isUcatSubject(classification)) return 0;
        if (classification.code === "MD-INT") return 1;
        if (classification.code === "GAMSAT") return 3;
        return 2;
      };
      buckets.MedPrep = buckets.MedPrep.map(function (li, index) {
        return { li: li, rank: medRank(li), index: index };
      }).sort(function (a, b) {
        return a.rank - b.rank || a.index - b.index;
      }).map(function (entry) {
        return entry.li;
      });
    }
    var orderedCategories = CATEGORY_DISPLAY_ORDER.concat(Object.keys(buckets).filter(function (c) {
      return CATEGORY_DISPLAY_ORDER.indexOf(c) === -1;
    }));
    orderedCategories.forEach(function (category) {
      var items = buckets[category];
      if (!items || items.length === 0) return;
      var header = document.createElement("li");
      header.className = "contour-subject-category-header";
      header.textContent = CATEGORY_DISPLAY_NAMES[category] || category;
      listParent.appendChild(header);
      categoryHeaderMap[category] = header;
      items.forEach(function (li) {
        listParent.appendChild(li);
      });
    });
  }
  function evaluateInterestedSubjectsOptions() {
    var location = getValue(FIELD_SELECTORS.location);
    var yearLevel = getValue(FIELD_SELECTORS.yearLevel);
    var selectedPrograms = getCheckedValues(FIELD_SELECTORS.programInterest);
    var selectedIntakeYear = getValue(FIELD_SELECTORS.intakeYear);
    var options = qAll(FIELD_SELECTORS.interestedSubjects);
    var anyVisible = false;
    var anyVisibleByCategory = {};
    // Subjects the student already trials or is enrolled in (URL prefetch)
    // don't render at all — nor does anything else in their lanes, per the
    // one-subject-per-lane rule. The summary card shows them instead, and a
    // category whose options all fall away takes its header with it
    // (Mani, 21 Aug 2026).
    var prefetchCodes = prefetchedTrialSubjectCodes.concat(prefetchedEnrolledSubjectCodes);
    var prefetchedLanes = {};
    if (prefetchCodes.length > 0) {
      options.forEach(function (opt) {
        var classification = getClassification(opt);
        if (!classification.code || prefetchCodes.indexOf(classification.code) === -1) return;
        var lanes = subjectExclusionLanes(classification);
        if (!lanes) return;
        lanes.forEach(function (lane) {
          prefetchedLanes[lane] = true;
        });
      });
    }
    options.forEach(function (opt) {
      var classification = getClassification(opt);
      applySignupName(opt, classification);
      relabelTestPrepSubject(opt, classification);
      stripStateSuffixFromLabel(opt, classification);
      relabelUcatSubject(opt, classification);
      relabelMathematicsToMaths(opt, classification);
      stripRedundantYearSuffix(opt, yearLevel);
      var matrixVerdict = subjectMatchesMatrix(classification, location, yearLevel, selectedIntakeYear);
      var locationOk;
      var yearOk;
      if (matrixVerdict === null) {
        locationOk = subjectMatchesLocation(classification.state, location);
        yearOk = subjectMatchesYearLevel(classification, yearLevel);
      } else {
        locationOk = matrixVerdict;
        yearOk = true;
      }
      var programOk = subjectMatchesPrograms(classification.program, selectedPrograms);
      var deliveryOk = subjectMatchesDelivery(classification);
      var intakeOk = subjectMatchesIntake(classification, selectedIntakeYear);
      var audienceOk = subjectMatchesAudience(classification);
      var alreadyHeld = prefetchCodes.length > 0 && !!classification.code && prefetchCodes.indexOf(classification.code) !== -1;
      var optionLanes = subjectExclusionLanes(classification);
      var prefetchBlocked = alreadyHeld || prefetchCodes.length > 0 && !!optionLanes && optionLanes.some(function (lane) { return prefetchedLanes[lane]; });
      var shouldShow = !prefetchBlocked && !!location && selectedPrograms.length > 0 && locationOk && programOk && yearOk && deliveryOk && intakeOk && audienceOk && !ucatBlockedForIntake(classification, selectedIntakeYear);
      // The submission overwrites the Web Form - Interested Subject property
      // wholesale, so a subject the record already holds must keep travelling
      // in it — otherwise adding one subject through the prefill link drops
      // the rest from the property, and the email built on that property
      // misreports the signup (Mani, 29 Aug 2026). It stays ticked in its
      // hidden input; on screen the summary card is what represents it.
      if (alreadyHeld && !opt.checked) setCheckboxChecked(opt, true);
      // A tick that predates the prefetch response on another subject in a
      // held subject's lane would still submit from a hidden input — clear it
      // while the input is still clickable.
      if (prefetchBlocked && !alreadyHeld && opt.checked) setCheckboxChecked(opt, false);
      if (alreadyHeld) {
        // hideOption clears the tick as it hides — a held subject hides bare
        // so its tick survives to submission.
        var heldWrap = optionWrapper(opt);
        if (heldWrap) heldWrap.style.display = "none";
      } else {
        shouldShow ? showOption(opt) : hideOption(opt);
      }
      updateInterviewProgramNote(opt, classification, yearLevel, shouldShow);
      if (shouldShow) {
        anyVisible = true;
        var category = classification.category || "Other";
        anyVisibleByCategory[category] = true;
      }
    });
    Object.keys(categoryHeaderMap).forEach(function (category) {
      categoryHeaderMap[category].style.display = anyVisibleByCategory[category] ? "" : "none";
    });
    toggleFieldWrapper(q(FIELD_SELECTORS.interestedSubjects), anyVisible);
    updateSubjectsRequiredMark(anyVisible);
    evaluateSubjectExclusions();
    updateCanAddMoreSubjects();
  }
  // The "(Year 12)" tag on QCE/HSC subject labels is dropped when the
  // student has selected Year 12 — they only see Year 12 subjects, so the
  // tag is noise (Amitav + Wassim, 18 Aug 2026). Year 11 and below keep
  // every label exactly as authored in the planning matrix, including
  // "(Year 11)" tags, so the two levels stay distinguishable side by side.
  // Unlike the other relabels this one is reversible: the pre-strip text is
  // cached per option so changing year level restores the tag.
  var yearSuffixBaseText = new WeakMap();
  function stripRedundantYearSuffix(opt, yearLevel) {
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    var base = yearSuffixBaseText.get(opt);
    if (base === undefined) {
      base = textNode.nodeValue;
      yearSuffixBaseText.set(opt, base);
    }
    var match = base.match(/^(.*?)\s*\(Year 12\)\s*$/);
    var next = match && yearLevel === "Year 12" ? match[1] : base;
    if (textNode.nodeValue !== next) textNode.nodeValue = next;
  }
  function relabelMathematicsToMaths(opt, classification) {
    // Education subject names spell out "Mathematics" ("Year 10 Advanced
    // Mathematics", "VCE Specialist Mathematics 3/4") but the frontend says
    // "Maths" for those (Amitav's request). TestPrep's "Selective Entry
    // Mathematics" keeps its full name. Display-only: the submitted
    // structured value is untouched. Only the leading text node is edited so
    // other injected spans survive.
    if (classification.program !== "Education") return;
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    var renamed = textNode.nodeValue.replace(/\bMathematics\b/g, "Maths");
    if (renamed !== textNode.nodeValue) textNode.nodeValue = renamed;
  }
  function relabelUcatSubject(opt, classification) {
    // UCAT options carry region and year info in the HubSpot label
    // ("UCAT (ANZ) - Year 10 / Year 11"), but location and year filtering
    // mean a student only ever sees one, so the frontend just says "UCAT"
    // (Amitav's request). Display-only: the submitted structured value is
    // untouched. Only the leading text node is edited so other injected
    // spans survive.
    if (!isUcatSubject(classification)) return;
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    if (textNode.nodeValue !== "UCAT") textNode.nodeValue = "UCAT";
  }
  function stripStateSuffixFromLabel(opt, classification) {
    // Subjects only ever show to students in a matching location, so the
    // trailing state tag in the HubSpot option label ("Year 8 Science (VIC)")
    // is redundant on screen (Amitav's request). Display-only: the submitted
    // structured value is untouched. Only the leading text node is edited so
    // other injected spans survive.
    if (!classification.state) return;
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    var pattern = new RegExp("\\s*\\(" + classification.state + "\\)\\s*$");
    var stripped = textNode.nodeValue.replace(pattern, "");
    if (stripped !== textNode.nodeValue) textNode.nodeValue = stripped;
  }
  // Subject display names come from the 'Subjects' sheet of the 2027
  // Curriculum Planning Matrix (signup_name column; Wassim, 18 Aug 2026) —
  // the sheet is the central reference for what students see. Applied
  // before the heuristic relabels, which stay as fallback for unmapped
  // codes. Display-only: submitted structured values are untouched.
  var SUBJECT_SIGNUP_NAMES = { "GAMSAT": "GAMSAT", "HSC-BIOL": "HSC Biology (Year 12)", "HSC-CHEM": "HSC Chemistry (Year 12)", "HSC-MADV": "HSC Maths Advanced (Year 12)", "HSC-MAE1": "HSC Maths Extension 1 (Year 12)", "HSC-MAE2": "HSC Maths Extension 2 (Year 12)", "HSC-PHYS": "HSC Physics (Year 12)", "MD-INT": "Medical & Dental Interviews", "NSW-EN07": "Year 7 English", "NSW-EN08": "Year 8 English", "NSW-EN09": "Year 9 English", "NSW-EN10": "Year 10 English", "NSW-MA07": "Year 7 Maths", "NSW-MA08": "Year 8 Maths", "NSW-MA09": "Year 9 Maths", "NSW-MA10": "Year 10 Maths", "NSW-SC07": "Year 7 Science", "NSW-SC08": "Year 8 Science", "NSW-SC09": "Year 9 Science", "NSW-SC10": "Year 10 Science", "PRE-BIOL": "Prelim Biology (Year 11)", "PRE-CHEM": "Prelim Chemistry (Year 11)", "PRE-MADV": "Prelim Maths Advanced (Year 11)", "PRE-MAE1": "Prelim Maths Extension 1 (Year 11)", "PRE-PHYS": "Prelim Physics (Year 11)", "QCE-BI12": "QCE Biology (Year 11)", "QCE-BI34": "QCE Biology (Year 12)", "QCE-CH12": "QCE Chemistry (Year 11)", "QCE-CH34": "QCE Chemistry (Year 12)", "QCE-MM12": "QCE Methods (Year 11)", "QCE-MM34": "QCE Methods (Year 12)", "QCE-PH12": "QCE Physics (Year 11)", "QCE-PH34": "QCE Physics (Year 12)", "QCE-SM12": "QCE Specialist Maths (Year 11)", "QCE-SM34": "QCE Specialist Maths (Year 12)", "QLD-EN07": "Year 7 English", "QLD-EN08": "Year 8 English", "QLD-EN09": "Year 9 English", "QLD-EN10": "Year 10 English", "QLD-MA07": "Year 7 Maths", "QLD-MA08": "Year 8 Maths", "QLD-MA09": "Year 9 Maths", "QLD-MA9A": "Year 9 Advanced Maths", "QLD-MA1A": "Year 10 Maths", "QLD-SC07": "Year 7 Science", "QLD-SC08": "Year 8 Science", "QLD-SC09": "Year 9 Science", "QLD-SC10": "Year 10 Science", "UCAT-ANZ-CORE": "UCAT", "UCAT-ANZ-MAST": "UCAT", "UCAT-UK-CORE": "UCAT", "UCAT-UK-MAST": "UCAT", "VCE-BI12": "VCE Biology 1/2", "VCE-BI34": "VCE Biology 3/4", "VCE-BI34-INT2": "-", "VCE-BI34-INT3": "-", "VCE-CH12": "VCE Chemistry 1/2", "VCE-CH34": "VCE Chemistry 3/4", "VCE-CH34-INT2": "-", "VCE-CH34-INT3": "-", "VCE-EL12": "VCE English Language 1/2", "VCE-EL34": "VCE English Language 3/4", "VCE-EN12": "VCE English 1/2", "VCE-EN34": "VCE English 3/4", "VCE-MM12": "VCE Methods 1/2", "VCE-MM34": "VCE Methods 3/4", "VCE-MM34-INT2": "VCE Mathematical Methods 3/4 Intensive", "VCE-MM34-INT3": "VCE Mathematical Methods 3/4 Intensive", "VCE-PH12": "VCE Physics 1/2", "VCE-PH34": "VCE Physics 3/4", "VCE-PH34-INT2": "-", "VCE-PH34-INT3": "-", "VCE-SM12": "VCE Specialist Maths 1/2", "VCE-SM34": "VCE Specialist Maths 3/4", "VCE-SM34-INT2": "VCE Specialist Mathematics 3/4 Intensive", "VCE-SM34-INT3": "VCE Specialist Mathematics 3/4 Intensive", "VIC-EN07": "Year 7 English", "VIC-EN08": "Year 8 English", "VIC-EN09": "Year 9 English", "VIC-EN10": "Year 10 English", "VIC-MA07": "Year 7 Maths", "VIC-MA08": "Year 8 Maths", "VIC-MA09": "Year 9 Maths", "VIC-MA1A": "Year 10 Advanced Maths", "VIC-MA9A": "Year 9 Advanced Maths", "VIC-SC07": "Year 7 Science", "VIC-SC08": "Year 8 Science", "VIC-SC09": "Year 9 Science", "VIC-SC10": "Year 10 Science", "VSC-EN05": "Scholarship English", "VSC-MA05": "Scholarship Maths", "VSC-WR05": "Scholarship Writing", "VSE-COEN": "Selective Entry English", "VSE-COMA": "Selective Entry Maths", "VSE-COWR": "Selective Entry Writing", "VSE-EN06": "Selective Entry English", "VSE-EN07": "Selective Entry English", "VSE-EN08": "Selective Entry English", "VSE-MA06": "Selective Entry Maths", "VSE-MA07": "Selective Entry Maths", "VSE-MA08": "Selective Entry Maths", "VSE-WR06": "Selective Entry Writing", "VSE-WR07": "Selective Entry Writing", "VSE-WR08": "Selective Entry Writing" };
  function applySignupName(opt, classification) {
    var name = classification.code && SUBJECT_SIGNUP_NAMES[classification.code];
    if (!name) return;
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    if (textNode.nodeValue !== name) textNode.nodeValue = name;
  }
  function relabelTestPrepSubject(opt, classification) {
    // TestPrep options only ever show to students of the matching year level
    // and selected intake year, so the "Year N" and "(2027)" in the HubSpot
    // option label are redundant on screen (Amitav's request): "Selective
    // Entry Year 8 English (2027)" reads "Selective Entry English" — the
    // year-level filter still picks the right code (VSE-EN08 for Year 8,
    // VSE-EN07 for Year 7, etc.). Display-only: the submitted structured
    // value is untouched. Only the leading text node is edited so other
    // injected spans survive.
    if (!classification.code) return;
    var pattern, replacement;
    if (classification.code.indexOf("VSC-") === 0) {
      pattern = /^\s*Year\s+\d+\s+(?=Scholarship\b)/;
      replacement = "";
    } else if (classification.code.indexOf("VSE-") === 0) {
      pattern = /^(\s*Selective Entry)\s+Year\s+\d+\s+/;
      replacement = "$1 ";
    } else {
      return;
    }
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var span = wrap.querySelector("input + span") || wrap;
    var textNode = span.firstChild;
    if (!textNode || textNode.nodeType !== 3) return;
    var stripped = textNode.nodeValue.replace(pattern, replacement).replace(/\s*\(\d{4}\)\s*$/, "");
    if (stripped !== textNode.nodeValue) textNode.nodeValue = stripped;
  }
  // Year 10-11 students can pick Medical & Dental Interviews, but the
  // program only starts for them at the end of Year 12 — an info icon beside
  // the subject explains this in a tooltip that opens on hover anywhere over
  // the option, or on focusing the icon (Amitav/Luke, 18 Aug 2026; tooltip
  // form per Amrit).
  var INTERVIEW_NOTE_TEXT = "Interview Program will start at the end of Year 12 - we will get in touch with you in Year 12.";
  var INTERVIEW_NOTE_YEAR_LEVELS = ["Year 10", "Year 11"];
  function updateInterviewProgramNote(opt, classification, yearLevel, optionVisible) {
    if (classification.code !== "MD-INT") return;
    var wrap = optionWrapper(opt);
    if (!wrap) return;
    var show = optionVisible && INTERVIEW_NOTE_YEAR_LEVELS.indexOf(yearLevel) !== -1;
    var tip = wrap.querySelector(".contour-info-tip");
    if (!tip) {
      if (!show) return;
      if (!document.getElementById("contour-info-tip-styles")) {
        var style = document.createElement("style");
        style.id = "contour-info-tip-styles";
        style.textContent = "" +
          ".hs-form .contour-info-tip { position: relative; display: inline-flex; align-items: center; justify-content: center; width: 15px; height: 15px; margin-left: 6px; border-radius: 50%; background: #9aa5b1; color: #FFFFFF; font-size: 10.5px; font-weight: 700; line-height: 1; vertical-align: middle; cursor: default; }" +
          ".hs-form .contour-info-tip__bubble { position: absolute; bottom: calc(100% + 9px); left: 50%; transform: translateX(-50%); width: 240px; padding: 10px 12px; border-radius: 8px; background: #0C3166; color: #FFFFFF; font-size: 12.5px; font-weight: 500; line-height: 1.45; text-align: left; opacity: 0; visibility: hidden; transition: opacity 0.15s ease; pointer-events: none; z-index: 5; }" +
          ".hs-form .contour-info-tip__bubble::after { content: \"\"; position: absolute; top: 100%; left: 50%; transform: translateX(-50%); border: 6px solid transparent; border-top-color: #0C3166; }" +
          // Hovering anywhere on the option (or focusing the icon) opens it.
          ".hs-form .contour-has-info-tip:hover .contour-info-tip__bubble, .hs-form .contour-info-tip:focus .contour-info-tip__bubble { opacity: 1; visibility: visible; }";
        document.head.appendChild(style);
      }
      tip = document.createElement("span");
      tip.className = "contour-info-tip";
      tip.setAttribute("tabindex", "0");
      tip.setAttribute("role", "img");
      tip.setAttribute("aria-label", INTERVIEW_NOTE_TEXT);
      tip.appendChild(document.createTextNode("i"));
      var bubble = document.createElement("span");
      bubble.className = "contour-info-tip__bubble";
      bubble.setAttribute("role", "tooltip");
      bubble.textContent = INTERVIEW_NOTE_TEXT;
      tip.appendChild(bubble);
      var labelSpan = wrap.querySelector("input + span") || wrap;
      labelSpan.appendChild(tip);
    }
    tip.style.display = show ? "inline-flex" : "none";
    wrap.classList.toggle("contour-has-info-tip", show);
  }
  // Subject Lane Matrix tab of the 2027 Curriculum Planning Matrix (Wassim,
  // 16 Sep 2026): the lanes each subject sits in. Two subjects sharing a lane
  // cannot be held at once, which is what the form blocks on screen. A
  // subject can sit in more than one lane — VIC highschool English is in both
  // ENGLISH and ENGLISH LANGUAGE, which is how "not possible to be in
  // Highschool English and Year 11 English/English Language at the same time"
  // falls out of the data rather than out of a special case here. Lane names
  // carry the column they came from, so the VIC lane and the QLD lane of the
  // same name never collide.
  var SUBJECT_LANES = { "GAMSAT": ["GAMSAT"], "HSC-BIOL": ["NSW|BIOLOGY"], "HSC-CHEM": ["NSW|CHEMISTRY"], "HSC-MADV": ["NSW|MATHS ADVANCED"], "HSC-MAE1": ["NSW|MATHS EXTENSION 1"], "HSC-MAE2": ["NSW|MATHS EXTENSION 2"], "HSC-PHYS": ["NSW|PHYSICS"], "NSW-EN07": ["NSW|ENGLISH"], "NSW-EN08": ["NSW|ENGLISH"], "NSW-EN09": ["NSW|ENGLISH"], "NSW-EN10": ["NSW|ENGLISH"], "NSW-MA07": ["NSW|HIGHSCHOOL MATHS"], "NSW-MA08": ["NSW|HIGHSCHOOL MATHS"], "NSW-MA09": ["NSW|HIGHSCHOOL MATHS"], "NSW-MA10": ["NSW|HIGHSCHOOL MATHS"], "NSW-SC07": ["NSW|HIGHSCHOOL SCIENCE"], "NSW-SC08": ["NSW|HIGHSCHOOL SCIENCE"], "NSW-SC09": ["NSW|HIGHSCHOOL SCIENCE"], "NSW-SC10": ["NSW|HIGHSCHOOL SCIENCE"], "PRE-BIOL": ["NSW|BIOLOGY"], "PRE-CHEM": ["NSW|CHEMISTRY"], "PRE-MADV": ["NSW|MATHS ADVANCED"], "PRE-MAE1": ["NSW|MATHS EXTENSION 1"], "PRE-PHYS": ["NSW|PHYSICS"], "QCE-BI12": ["QLD|BIOLOGY"], "QCE-BI34": ["QLD|BIOLOGY"], "QCE-CH12": ["QLD|CHEMISTRY"], "QCE-CH34": ["QLD|CHEMISTRY"], "QCE-MM12": ["QLD|MATHS METHODS"], "QCE-MM34": ["QLD|MATHS METHODS"], "QCE-PH12": ["QLD|PHYSICS"], "QCE-PH34": ["QLD|PHYSICS"], "QCE-SM12": ["QLD|MATHS SPECIALIST"], "QCE-SM34": ["QLD|MATHS SPECIALIST"], "QLD-EN07": ["QLD|ENGLISH"], "QLD-EN08": ["QLD|ENGLISH"], "QLD-EN09": ["QLD|ENGLISH"], "QLD-EN10": ["QLD|ENGLISH"], "QLD-MA07": ["QLD|HIGHSCHOOL MATHS"], "QLD-MA08": ["QLD|HIGHSCHOOL MATHS"], "QLD-MA9A": ["QLD|HIGHSCHOOL MATHS"], "QLD-MA1A": ["QLD|HIGHSCHOOL MATHS"], "QLD-SC07": ["QLD|HIGHSCHOOL SCIENCE"], "QLD-SC08": ["QLD|HIGHSCHOOL SCIENCE"], "QLD-SC09": ["QLD|HIGHSCHOOL SCIENCE"], "QLD-SC10": ["QLD|HIGHSCHOOL SCIENCE"], "UCAT-ANZ-CORE": ["UCAT"], "UCAT-ANZ-MAST": ["UCAT"], "UCAT-UK-MAST": ["UCAT"], "VCE-BI12": ["VIC|BIOLOGY"], "VCE-BI34": ["VIC|BIOLOGY"], "VCE-CH12": ["VIC|CHEMISTRY"], "VCE-CH34": ["VIC|CHEMISTRY"], "VCE-EL12": ["VIC|ENGLISH LANGUAGE"], "VCE-EL34": ["VIC|ENGLISH LANGUAGE"], "VCE-EN12": ["VIC|ENGLISH"], "VCE-EN34": ["VIC|ENGLISH"], "VCE-MM12": ["VIC|MATHS METHODS"], "VCE-MM34": ["VIC|MATHS METHODS"], "VCE-PH12": ["VIC|PHYSICS"], "VCE-PH34": ["VIC|PHYSICS"], "VCE-SM12": ["VIC|MATHS SPECIALIST"], "VCE-SM34": ["VIC|MATHS SPECIALIST"], "VIC-EN07": ["VIC|ENGLISH", "VIC|ENGLISH LANGUAGE"], "VIC-EN08": ["VIC|ENGLISH", "VIC|ENGLISH LANGUAGE"], "VIC-EN09": ["VIC|ENGLISH", "VIC|ENGLISH LANGUAGE"], "VIC-EN10": ["VIC|ENGLISH", "VIC|ENGLISH LANGUAGE"], "VIC-MA07": ["VIC|HIGHSCHOOL MATHS"], "VIC-MA08": ["VIC|HIGHSCHOOL MATHS"], "VIC-MA1A": ["VIC|HIGHSCHOOL MATHS"], "VIC-MA9A": ["VIC|HIGHSCHOOL MATHS"], "VIC-SC07": ["VIC|HIGHSCHOOL SCIENCE"], "VIC-SC08": ["VIC|HIGHSCHOOL SCIENCE"], "VIC-SC09": ["VIC|HIGHSCHOOL SCIENCE"], "VIC-SC10": ["VIC|HIGHSCHOOL SCIENCE"], "VSC-EN05": ["VIC|SELECTIVE ENGLISH"], "VSC-MA05": ["VIC|SELECTIVE MATHS"], "VSC-WR05": ["VIC|SELECTIVE WRITING"], "VSE-EN06": ["VIC|SELECTIVE ENGLISH"], "VSE-EN07": ["VIC|SELECTIVE ENGLISH"], "VSE-EN08": ["VIC|SELECTIVE ENGLISH"], "VSE-MA06": ["VIC|SELECTIVE MATHS"], "VSE-MA07": ["VIC|SELECTIVE MATHS"], "VSE-MA08": ["VIC|SELECTIVE MATHS"], "VSE-WR06": ["VIC|SELECTIVE WRITING"], "VSE-WR07": ["VIC|SELECTIVE WRITING"], "VSE-WR08": ["VIC|SELECTIVE WRITING"] };
  // 2026-only codes the AY27 lane sheet does not list. Without them they
  // would fall back to the subject-token key below while the AY27 siblings
  // they share a 2026 cell with use lanes, and the pair would quietly stop
  // blocking each other — VIC-MA09 sits with VIC-MA08 and VIC-MA1A in the
  // 2026 VIC Year 8/9 cells.
  var LEGACY_SUBJECT_LANES = { "QLD-MA09": ["QLD|HIGHSCHOOL MATHS"], "VIC-MA09": ["VIC|HIGHSCHOOL MATHS"], "UCAT-UK-CORE": ["UCAT"] };
  function subjectExclusionLanes(classification) {
    // The lane sheet is the authority. Anything it does not cover — test
    // subjects, a subject HubSpot offers before this file learns about it —
    // keeps the old one-level-per-subject key, prefixed so it can never
    // collide with a lane name.
    if (classification.code) {
      var lanes = SUBJECT_LANES[classification.code] || LEGACY_SUBJECT_LANES[classification.code];
      if (lanes) return lanes;
    }
    if (classification.program !== "Education") return null;
    if (!classification.subject) return null;
    return ["subject:" + classification.state + "|" + classification.subject];
  }
  function ensureSubjectExclusionNote(opt) {
    var wrap = optionWrapper(opt);
    if (!wrap) return null;
    var note = wrap.querySelector(".contour-subject-exclusion-note");
    if (note) return note;
    note = document.createElement("span");
    note.className = "contour-subject-exclusion-note";
    note.style.display = "none";
    wrap.appendChild(note);
    return note;
  }
  // Manual ticks only: subjects already trialled/enrolled (URL prefetch) are
  // filtered out of the option list itself in evaluateInterestedSubjectsOptions,
  // together with their one-level siblings, so they never reach here.
  /* =========================================================
     CAN ADD MORE SUBJECTS — a hidden yes/no for the sales team
     -----------------------------------------------------------
     Answers "is there anything left for this student to add?", so a signup
     with one subject can be read as either "they picked one of many" or
     "one was all we had for them" (Amrit, 23 Aug 2026).

     It counts what the student COULD still take, not what is on screen: a
     subject under a program they have not ticked still counts, because
     ticking it is one click away. What does not count is anything the
     matrix rules out for their location, year level and intake, anything
     they already trial or are enrolled in, whatever they have already
     ticked, and the other level of a subject they have ticked — that one is
     the case this field exists for, where Education is the only eligible
     program, it offers two levels of one subject, and taking either rules
     out the other.

     Undetermined reads as yes: before the location, year level and intake
     are answered there is nothing to judge, and a false "we had nothing for
     them" is the more expensive mistake of the two.
     ========================================================= */
  function canAddMoreSubjects() {
    var location = getValue(FIELD_SELECTORS.location);
    var yearLevel = getValue(FIELD_SELECTORS.yearLevel);
    var intakeYear = getValue(FIELD_SELECTORS.intakeYear);
    if (!location || !yearLevel || !intakeYear) return true;
    var options = qAll(FIELD_SELECTORS.interestedSubjects);
    if (options.length === 0) return true;
    var prefetchCodes = prefetchedTrialSubjectCodes.concat(prefetchedEnrolledSubjectCodes);
    // One subject per lane: a ticked or already-held option closes the door
    // on every other subject in its lanes, which is exactly what
    // evaluateSubjectExclusions does on screen.
    var closedLanes = {};
    options.forEach(function (opt) {
      var classification = getClassification(opt);
      var lanes = subjectExclusionLanes(classification);
      if (!lanes) return;
      var closed = opt.checked || (classification.code && prefetchCodes.indexOf(classification.code) !== -1);
      if (!closed) return;
      lanes.forEach(function (lane) {
        closedLanes[lane] = true;
      });
    });
    for (var i = 0; i < options.length; i++) {
      var opt = options[i];
      if (opt.checked) continue;
      var classification = getClassification(opt);
      if (classification.code && prefetchCodes.indexOf(classification.code) !== -1) continue;
      var lanes = subjectExclusionLanes(classification);
      if (lanes && lanes.some(function (lane) { return closedLanes[lane]; })) continue;
      if (!subjectMatchesAudience(classification)) continue;
      // Same eligibility the option list is built from, minus the test for
      // which programs are ticked.
      var matrixVerdict = subjectMatchesMatrix(classification, location, yearLevel, intakeYear);
      if (matrixVerdict === false) continue;
      if (matrixVerdict === null) {
        if (!subjectMatchesLocation(classification.state, location)) continue;
        if (!subjectMatchesYearLevel(classification, yearLevel)) continue;
      }
      if (!subjectMatchesDelivery(classification)) continue;
      if (!subjectMatchesIntake(classification, intakeYear)) continue;
      if (ucatBlockedForIntake(classification, intakeYear)) continue;
      return true;
    }
    return false;
  }
  // Written to whichever shape the field takes: HubSpot renders a hidden
  // single checkbox as a plain hidden input on some forms and as a checkbox
  // with display:none on others. Absent field, nothing to do — the flag is
  // still a draft on the form at the time of writing.
  function updateCanAddMoreSubjects() {
    var fields = qAll(FIELD_SELECTORS.canAddMoreSubjects);
    if (fields.length === 0) return;
    var value = canAddMoreSubjects();
    fields.forEach(function (el) {
      if (el.type === "checkbox" || el.type === "radio") {
        if (el.checked === value) return;
        asProgrammaticEdit(function () {
          el.checked = value;
          el.dispatchEvent(new Event("input", { bubbles: true }));
          el.dispatchEvent(new Event("change", { bubbles: true }));
        });
        return;
      }
      var text = value ? "true" : "false";
      if ((el.value || "") === text) return;
      asProgrammaticEdit(function () {
        el.value = text;
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  }
  function evaluateSubjectExclusions() {
    var options = qAll(FIELD_SELECTORS.interestedSubjects);
    var checkedByLane = {};
    options.forEach(function (opt) {
      if (!opt.checked) return;
      var lanes = subjectExclusionLanes(getClassification(opt));
      if (!lanes) return;
      lanes.forEach(function (lane) {
        if (!checkedByLane[lane]) checkedByLane[lane] = opt;
      });
    });
    options.forEach(function (opt) {
      var wrap = optionWrapper(opt);
      var isVisible = wrap && wrap.style.display !== "none";
      var classification = getClassification(opt);
      var lanes = subjectExclusionLanes(classification);
      var blockingOption = null;
      if (lanes) {
        for (var i = 0; i < lanes.length && !blockingOption; i++) {
          var holder = checkedByLane[lanes[i]];
          if (holder && holder !== opt) blockingOption = holder;
        }
      }
      var blocked = isVisible && !!blockingOption;
      var note = ensureSubjectExclusionNote(opt);
      opt.disabled = blocked;
      if (wrap) wrap.classList.toggle("contour-subject-option--blocked", blocked);
      if (note) {
        if (blocked) {
          // Two levels of one subject is the case students meet most, and
          // saying so is clearer than naming the lane. A lane that spans more
          // than one subject — highschool English and VCE English — gets the
          // general wording instead, because "one level" would read as wrong.
          var blockingSubject = getClassification(blockingOption).subject;
          note.textContent = blockingSubject && blockingSubject === classification.subject
            ? "You can only select one level of this subject"
            : "You can only select one subject from this group";
          note.style.display = "";
        } else {
          note.style.display = "none";
        }
      }
    });
    // Ticking a subject closes the door on its other level, so the answer to
    // "is there anything left?" changes here too. The full option pass above
    // does not re-run on a subject tick, only this one does.
    updateCanAddMoreSubjects();
  }
  var campusClassificationCache = new WeakMap;
  function getCampusClassification(inputEl) {
    if (campusClassificationCache.has(inputEl)) {
      return campusClassificationCache.get(inputEl);
    }
    var parsed = parseStructuredCampusValue(inputEl.value);
    var classification;
    if (parsed) {
      classification = classificationFromStructuredCampusValue(parsed);
    } else {
      console.warn('Contour Form 1 logic: campus option "' + optionLabelText(inputEl) + '" has no valid structured value — always shown until fixed.');
      classification = {
        code: null,
        state: null,
        country: null
      };
    }
    campusClassificationCache.set(inputEl, classification);
    return classification;
  }
  // The section divider above the campus field only makes sense while the
  // field itself renders (it hides for MedPrep-only signups).
  function toggleCampusDivider(shouldShow) {
    var divider = formRoot.querySelector("#contour-divider-campus");
    if (divider) divider.style.display = shouldShow ? "" : "none";
  }
  /* Med School Entry runs online and nowhere else, so Online is not a campus
     choice for it — it is a consequence of picking the program. It was only
     being forced when MedPrep was the *only* program picked, and that case
     hides the campus question outright; pick Med School Entry alongside High
     School Tutoring and the question appeared with Online free to be unticked,
     which is what Angad hit (23 Aug 2026).

     Forced and explained, rather than forced quietly: a tick nobody made is
     worth a line saying who made it. */
  var CAMPUS_NOTE_CLASS = "contour-campus-note";
  var CAMPUS_NOTE_TEXT = "Online is selected for you because Contour MedPrep is delivered online. You can still add campuses for your other programs.";
  function renderCampusOnlineNote(show) {
    var field = q(FIELD_SELECTORS.campus);
    var wrap = field ? fieldWrapper(field) : null;
    if (!wrap) return;
    var note = wrap.querySelector("." + CAMPUS_NOTE_CLASS);
    if (!show) {
      if (note && note.parentNode) note.parentNode.removeChild(note);
      return;
    }
    if (!note) {
      /* No badge. The amber already says "notice", so the icon was saying it
         twice — and the school hint's badge works because that hint is one
         short line, where it reads as a bullet; beside two lines of prose it
         reads as decoration (Amrit, 25 Aug 2026).

         It also leaves the two notes differing in shape and not only colour:
         a blue badge over one line means "do this next", an amber block of
         prose means "this was done for you". That is a stronger distinction
         than the same shape in two colours, and it is the one that matters,
         since the second kind is easy to mistake for an error. */
      note = document.createElement("p");
      note.className = CAMPUS_NOTE_CLASS;
      note.setAttribute("role", "status");
      note.setAttribute("aria-live", "polite");
      note.textContent = CAMPUS_NOTE_TEXT;
      wrap.appendChild(note);
      return;
    }
    // Kept last: HubSpot appends its own error list on a re-render, and the
    // note explaining a tick belongs under the ticks, not under the error.
    if (note !== wrap.lastElementChild) wrap.appendChild(note);
  }
  /* The note says the tick was made for them; this is what makes that true.
     Forcing Online on every pass only held until the next pass — untick it
     and it stayed unticked until a program changed, so the note sat above a
     campus list that no longer matched it. While MedPrep is in the basket
     Online is not a choice, so the tile refuses to come off (Amrit, 1 Sep
     2026). The lock lifts with the same condition that set it. */
  var CAMPUS_LOCK_ATTR = "data-contour-campus-locked";
  var CAMPUS_LOCK_CLASS = "contour-campus-option--locked";
  var CAMPUS_LOCK_BOUND_ATTR = "data-contour-campus-lock-bound";
  function setCampusOptionLocked(opt, locked) {
    if (!opt) return;
    if (locked) {
      opt.setAttribute(CAMPUS_LOCK_ATTR, "true");
      // Not `disabled`: a disabled box is left out of the submission, and the
      // whole point of the lock is that Online reaches HubSpot.
      opt.setAttribute("aria-disabled", "true");
    } else {
      opt.removeAttribute(CAMPUS_LOCK_ATTR);
      opt.removeAttribute("aria-disabled");
    }
    var wrap = optionWrapper(opt);
    if (wrap) wrap.classList.toggle(CAMPUS_LOCK_CLASS, locked);
  }
  function guardLockedCampusOptions() {
    if (!formRoot || formRoot.hasAttribute(CAMPUS_LOCK_BOUND_ATTR)) return;
    formRoot.setAttribute(CAMPUS_LOCK_BOUND_ATTR, "true");
    /* Capture on the form rather than the input: HubSpot re-renders replace
       the option nodes, and the card click-area fix re-issues the press as a
       click on the input itself — this sees both, and sees them before
       HubSpot's own handlers. */
    formRoot.addEventListener("click", function (e) {
      var input = e.target;
      if (!input || input.tagName !== "INPUT" || input.type !== "checkbox") return;
      if (!input.hasAttribute(CAMPUS_LOCK_ATTR)) return;
      // The form's own re-ticks go through setCheckboxChecked, which clicks
      // the box for real — those must still land.
      if (isProgrammaticEdit()) return;
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }
  function evaluateCampusOptions() {
    var location = getValue(FIELD_SELECTORS.location);
    var selectedPrograms = getCheckedValues(FIELD_SELECTORS.programInterest);
    var options = qAll(FIELD_SELECTORS.campus);
    var isMedPrepOnly = selectedPrograms.length === 1 && selectedPrograms[0] === "MedPrep";
    if (isMedPrepOnly) {
      options.forEach(function (opt) {
        var isOnline = getCampusClassification(opt).code === "ONLINE";
        setCheckboxChecked(opt, isOnline);
        // The question is off screen, so there is nothing to lock against.
        setCampusOptionLocked(opt, false);
      });
      toggleFieldWrapper(q(FIELD_SELECTORS.campus), false);
      toggleCampusDivider(false);
      updateCampusRequiredMark(false);
      // Nothing on screen to explain.
      renderCampusOnlineNote(false);
      return;
    }
    var fieldShouldShow = selectedPrograms.length > 0;
    // MedPrep alongside something else: the question is asked, and Online is
    // answered for them.
    var medPrepWithOthers = selectedPrograms.indexOf("MedPrep") !== -1;
    options.forEach(function (opt) {
      var classification = getCampusClassification(opt);
      var shouldShow = fieldShouldShow && subjectMatchesLocation(classification.state, location);
      if (isAbsorbedGlenCampusOption(opt)) {
        // Never a card of its own: it is ticked with the Glen Waverley card.
        var absorbedWrap = optionWrapper(opt);
        if (absorbedWrap) absorbedWrap.style.display = "none";
        if (!shouldShow) setCheckboxChecked(opt, false);
        return;
      }
      shouldShow ? showOption(opt) : hideOption(opt);
      var forcedOnline = medPrepWithOthers && classification.code === "ONLINE" && shouldShow;
      if (forcedOnline && !opt.checked) setCheckboxChecked(opt, true);
      setCampusOptionLocked(opt, forcedOnline);
    });
    syncGlenCampuses(null);
    renderCampusOnlineNote(fieldShouldShow && medPrepWithOthers);
    toggleFieldWrapper(q(FIELD_SELECTORS.campus), fieldShouldShow);
    toggleCampusDivider(fieldShouldShow);
    updateCampusRequiredMark(fieldShouldShow);
  }
  function fixRadioCardClickArea() {
    qAll(".hs-fieldtype-radio .hs-form-radio-display").forEach(function (label) {
      label.addEventListener("click", function (e) {
        var input = label.querySelector('input[type="radio"]');
        if (!input || e.target === input) return;
        e.preventDefault();
        if (!input.checked) input.click();
      }, true);
    });
  }
  function fixCheckboxCardClickArea() {
    qAll(".hs-fieldtype-checkbox .hs-form-checkbox-display").forEach(function (label) {
      label.addEventListener("click", function (e) {
        var input = label.querySelector('input[type="checkbox"]');
        if (!input || e.target === input) return;
        e.preventDefault();
        input.click();
      }, true);
    });
  }
  function fixProgramCardClickArea() {
    qAll(".contour-program-card").forEach(function (label) {
      label.addEventListener("click", function (e) {
        var input = label.querySelector('input[type="checkbox"]');
        if (!input || e.target === input) return;
        e.preventDefault();
        input.click();
      }, true);
    });
  }
  // Overridable so the local test page can point at functions running on
  // localhost — one port each, which is why these are three settings and not
  // one base. Read at load, so window.ContourForm1Config has to be set BEFORE
  // this file (both embeds already do that; see webflow/embed.html).
  var PREFETCH_ENDPOINT = settingValue("prefetchEndpoint");
  // Flips the one property a HubSpot workflow enrols on to send the "continue
  // your signup" email. Separate function, not a prefetch route, so the only
  // endpoint holding a write-scoped token is the one that needs it.
  var SEND_LINK_ENDPOINT = settingValue("sendLinkEndpoint");
  // functions/email-verify — domain-level deliverability verdict for an address.
  var EMAIL_VERIFY_ENDPOINT = settingValue("emailVerifyEndpoint");
  // Shared by the school search and by the completeness test that decides
  // whether Academic Details is finished.
  var SCHOOL_MIN_SEARCH_CHARS = 2;
  var STUDENT_ID_PARAM = "student_id";
  var EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var prefetchedTrialSubjectCodes = [];
  var prefetchedEnrolledSubjectCodes = [];
  // A held subject (already trialling/enrolled per the prefill fetch) stays
  // ticked in a hidden input purely so the submission carries it — see
  // evaluateInterestedSubjectsOptions. UI that reacts to "what the visitor
  // picked this session" must leave those ticks out.
  function isHeldSubjectOption(opt) {
    if (prefetchedTrialSubjectCodes.length === 0 && prefetchedEnrolledSubjectCodes.length === 0) return false;
    var code = getClassification(opt).code;
    if (!code) return false;
    return prefetchedTrialSubjectCodes.indexOf(code) !== -1 || prefetchedEnrolledSubjectCodes.indexOf(code) !== -1;
  }
  /* =========================================================
     CAMPAIGN RECOGNITION — one shared campaign link, pre-filled for a
     visitor HubSpot already knows
     -----------------------------------------------------------
     A visitor who reaches a campaign link (a valid preset, see LINK PRESETS)
     from a HubSpot marketing email click (_hsenc or _hsmi on the URL), in a
     browser HubSpot already ties to a contact (the hubspotutk cookie, set by
     the tracking code once the visitor has submitted a HubSpot form or a
     click has been processed), is pre-filled from that contact through
     functions/prefetch ?utk= — the signed-link path exactly: the record wins
     over a local draft, the email is locked and the presets still apply.
     Started at script load, like the signed-link fetch, so the answer is
     usually back before the form renders.

     Safeguards, because a cookie is weaker than a signed link (a forwarded
     email or a shared computer can tie the browser to someone else):
       - campaign links only, never internal mode, and only from an email
         click (switch recognitionNeedsEmailClick off to accept any visit);
       - the server returns the recognised person's own details only: no
         guardian, no student on a guardian's record;
       - "Not you? Clear the form" ends recognition for the tab, and so does
         the visitor's first edit, so a refresh restores their own answers
         instead of the record;
       - off with campaignRecognition, or server side with RECOGNITION=off.
     ========================================================= */
  var CAMPAIGN_YEAR_PARAM = "preset_year";
  var CAMPAIGN_LOCATION_PARAM = "preset_location";
  var CAMPAIGN_LOCATIONS = ["VIC", "NSW", "QLD", "WA", "SA", "TAS", "ACT", "NT", "New Zealand"];
  var RECOGNITION_DECLINED_KEY = "contour_form1_recognition_declined";
  var RECOGNITION_DONE_KEY = "contour_form1_recognition_done";
  var HUBSPOT_UTK = /(?:^|;\s*)hubspotutk=([0-9a-f]{32})(?=;|$)/i;
  var recognitionRequested = false;
  function campaignPresetInUrl() {
    if (/^\d{4}$/.test(getUrlParam(CAMPAIGN_YEAR_PARAM, true).trim())) return true;
    var asked = getUrlParam(CAMPAIGN_LOCATION_PARAM, true).trim().toLowerCase();
    return CAMPAIGN_LOCATIONS.some(function (value) {
      return value.toLowerCase() === asked;
    });
  }
  function tabFlag(key) {
    try {
      return window.sessionStorage.getItem(key) === "1";
    } catch (err) {
      return false;
    }
  }
  function setTabFlag(key) {
    try {
      window.sessionStorage.setItem(key, "1");
    } catch (err) { }
  }
  // The query for ?utk= when this visit may be recognised, "" when not. Read
  // at script load: the internal-mode constants are not assigned yet, so the
  // type parameter is read directly.
  function recognitionQuery() {
    if (!featureEnabled("campaignRecognition")) return "";
    if (getUrlParam("type").trim().toLowerCase() === "internal") return "";
    if (!campaignPresetInUrl()) return "";
    if (featureEnabled("recognitionNeedsEmailClick") && !getUrlParam("_hsenc") && !getUrlParam("_hsmi")) return "";
    if (tabFlag(RECOGNITION_DECLINED_KEY) || tabFlag(RECOGNITION_DONE_KEY)) return "";
    var match = HUBSPOT_UTK.exec(document.cookie || "");
    if (!match) return "";
    recognitionRequested = true;
    return "utk=" + match[1].toLowerCase();
  }
  function startUrlPrefetch() {
    if (!PREFETCH_ENDPOINT) return null;
    var studentId = getUrlParam(STUDENT_ID_PARAM);
    var query = studentId ? "studentId=" + encodeURIComponent(studentId) : recognitionQuery();
    if (!query) return null;
    var request = fetch(PREFETCH_ENDPOINT + "/prefetch?" + query).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).catch(function (err) {
      console.warn("Contour Form 1 logic: URL prefetch failed —", err);
      return null;
    });
    var timeout = new Promise(function (resolve) {
      setTimeout(function () {
        resolve(null);
      }, 8000);
    });
    return Promise.race([request, timeout]);
  }
  var urlPrefetchPromise = startUrlPrefetch();
  function showFormLoader() {
    if (document.getElementById("contour-form-loader")) return;
    var loader = document.createElement("div");
    loader.id = "contour-form-loader";
    loader.className = "contour-form-loader";
    var spinner = document.createElement("div");
    spinner.className = "contour-form-loader__spinner";
    loader.appendChild(spinner);
    var text = document.createElement("p");
    text.className = "contour-form-loader__text";
    text.textContent = "Fetching your details…";
    loader.appendChild(text);
    formRoot.parentNode.insertBefore(loader, formRoot);
    formRoot.style.display = "none";
  }
  function hideFormLoader() {
    var loader = document.getElementById("contour-form-loader");
    if (loader && loader.parentNode) loader.parentNode.removeChild(loader);
    formRoot.style.removeProperty("display");
  }
  function splitMultiValue(raw) {
    if (!raw) return [];
    return String(raw).split(";").map(function (s) {
      return s.trim();
    }).filter(function (s) {
      return s.length > 0;
    });
  }
  function setSelectOrTextValue(selector, value) {
    var el = q(selector);
    if (!el || value === undefined || value === null || value === "") return;
    el.value = value;
    asProgrammaticEdit(function () {
      el.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      el.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    });
  }
  function attemptCheckboxValues(selector, values, excludeCodes) {
    if (!values || values.length === 0) return [];
    var remaining = [];
    values.forEach(function (value) {
      if (excludeCodes && excludeCodes.length > 0) {
        var parsed = parseStructuredSubjectValue(value);
        if (parsed && excludeCodes.indexOf(parsed.code) !== -1) return;
      }
      var applied = false;
      qAll(selector).forEach(function (opt) {
        if (applied || opt.value !== value) return;
        var wrap = optionWrapper(opt);
        var visible = !wrap || wrap.style.display !== "none";
        if (opt.disabled || !visible) return;
        setCheckboxChecked(opt, true);
        applied = true;
      });
      if (!applied) remaining.push(value);
    });
    return remaining;
  }
  var pendingPrefill = null;
  var applyingPendingPrefill = false;
  function applyPendingPrefill() {
    if (!pendingPrefill || applyingPendingPrefill) return;
    applyingPendingPrefill = true;
    var excludeCodes = prefetchedTrialSubjectCodes.concat(prefetchedEnrolledSubjectCodes);
    pendingPrefill.programs = attemptCheckboxValues(FIELD_SELECTORS.programInterest, pendingPrefill.programs);
    pendingPrefill.subjects = attemptCheckboxValues(FIELD_SELECTORS.interestedSubjects, pendingPrefill.subjects, excludeCodes);
    pendingPrefill.campuses = attemptCheckboxValues(FIELD_SELECTORS.campus, glenPrefillValues(pendingPrefill.campuses));
    if (pendingPrefill.programs.length === 0 && pendingPrefill.subjects.length === 0 && pendingPrefill.campuses.length === 0) {
      pendingPrefill = null;
    }
    applyingPendingPrefill = false;
  }
  function setTextWhenPresent(selector, value, tries) {
    if (value === undefined || value === null || value === "") return;
    var el = q(selector);
    if (el) {
      setSelectOrTextValue(selector, value);
      return;
    }
    if (tries <= 0) return;
    setTimeout(function () {
      setTextWhenPresent(selector, value, tries - 1);
    }, 150);
  }
  // "Country" is HubSpot's own 250-option select, conditional on Your Location
  // being International, and its option values are the country names rather
  // than codes. A stored value can arrive in any casing, and assigning a select
  // a value it has no option for leaves it silently blank on a required field,
  // so resolve against the options and only set on a match.
  function setCountryWhenPresent(value, tries) {
    if (value === undefined || value === null || value === "") return;
    var el = q(FIELD_SELECTORS.country);
    if (el) {
      var wanted = String(value).trim().toLowerCase();
      for (var i = 0; i < el.options.length; i++) {
        var opt = el.options[i];
        if (opt.value.trim().toLowerCase() === wanted || opt.textContent.trim().toLowerCase() === wanted) {
          setSelectOrTextValue(FIELD_SELECTORS.country, opt.value);
          return;
        }
      }
      return;
    }
    if (tries <= 0) return;
    setTimeout(function () {
      setCountryWhenPresent(value, tries - 1);
    }, 150);
  }
  // Complete ITU E.164 country calling codes (longest-prefix order; shared
  // codes map to the primary country: +1 -> us, +7 -> ru, +44 -> gb).
  var PHONE_DIAL_CODES = [["211", "ss"], ["212", "ma"], ["213", "dz"], ["216", "tn"], ["218", "ly"], ["220", "gm"], ["221", "sn"], ["222", "mr"], ["223", "ml"], ["224", "gn"], ["225", "ci"], ["226", "bf"], ["227", "ne"], ["228", "tg"], ["229", "bj"], ["230", "mu"], ["231", "lr"], ["232", "sl"], ["233", "gh"], ["234", "ng"], ["235", "td"], ["236", "cf"], ["237", "cm"], ["238", "cv"], ["239", "st"], ["240", "gq"], ["241", "ga"], ["242", "cg"], ["243", "cd"], ["244", "ao"], ["245", "gw"], ["246", "io"], ["248", "sc"], ["249", "sd"], ["250", "rw"], ["251", "et"], ["252", "so"], ["253", "dj"], ["254", "ke"], ["255", "tz"], ["256", "ug"], ["257", "bi"], ["258", "mz"], ["260", "zm"], ["261", "mg"], ["262", "re"], ["263", "zw"], ["264", "na"], ["265", "mw"], ["266", "ls"], ["267", "bw"], ["268", "sz"], ["269", "km"], ["290", "sh"], ["291", "er"], ["297", "aw"], ["298", "fo"], ["299", "gl"], ["350", "gi"], ["351", "pt"], ["352", "lu"], ["353", "ie"], ["354", "is"], ["355", "al"], ["356", "mt"], ["357", "cy"], ["358", "fi"], ["359", "bg"], ["370", "lt"], ["371", "lv"], ["372", "ee"], ["373", "md"], ["374", "am"], ["375", "by"], ["376", "ad"], ["377", "mc"], ["378", "sm"], ["380", "ua"], ["381", "rs"], ["382", "me"], ["383", "xk"], ["385", "hr"], ["386", "si"], ["387", "ba"], ["389", "mk"], ["420", "cz"], ["421", "sk"], ["423", "li"], ["500", "fk"], ["501", "bz"], ["502", "gt"], ["503", "sv"], ["504", "hn"], ["505", "ni"], ["506", "cr"], ["507", "pa"], ["508", "pm"], ["509", "ht"], ["590", "gp"], ["591", "bo"], ["592", "gy"], ["593", "ec"], ["595", "py"], ["597", "sr"], ["598", "uy"], ["599", "cw"], ["670", "tl"], ["672", "nf"], ["673", "bn"], ["674", "nr"], ["675", "pg"], ["676", "to"], ["677", "sb"], ["678", "vu"], ["679", "fj"], ["680", "pw"], ["681", "wf"], ["682", "ck"], ["683", "nu"], ["685", "ws"], ["686", "ki"], ["687", "nc"], ["688", "tv"], ["689", "pf"], ["690", "tk"], ["691", "fm"], ["692", "mh"], ["850", "kp"], ["852", "hk"], ["853", "mo"], ["855", "kh"], ["856", "la"], ["880", "bd"], ["886", "tw"], ["960", "mv"], ["961", "lb"], ["962", "jo"], ["963", "sy"], ["964", "iq"], ["965", "kw"], ["966", "sa"], ["967", "ye"], ["968", "om"], ["970", "ps"], ["971", "ae"], ["972", "il"], ["973", "bh"], ["974", "qa"], ["975", "bt"], ["976", "mn"], ["977", "np"], ["992", "tj"], ["993", "tm"], ["994", "az"], ["995", "ge"], ["996", "kg"], ["998", "uz"], ["20", "eg"], ["27", "za"], ["30", "gr"], ["31", "nl"], ["32", "be"], ["33", "fr"], ["34", "es"], ["36", "hu"], ["39", "it"], ["40", "ro"], ["41", "ch"], ["43", "at"], ["44", "gb"], ["45", "dk"], ["46", "se"], ["47", "no"], ["48", "pl"], ["49", "de"], ["51", "pe"], ["52", "mx"], ["53", "cu"], ["54", "ar"], ["55", "br"], ["56", "cl"], ["57", "co"], ["58", "ve"], ["60", "my"], ["61", "au"], ["62", "id"], ["63", "ph"], ["64", "nz"], ["65", "sg"], ["66", "th"], ["81", "jp"], ["82", "kr"], ["84", "vn"], ["86", "cn"], ["90", "tr"], ["91", "in"], ["92", "pk"], ["93", "af"], ["94", "lk"], ["95", "mm"], ["98", "ir"], ["1", "us"], ["7", "ru"]];
  function splitE164(value) {
    if (!value || value.charAt(0) !== "+") return null;
    var digits = value.slice(1).replace(/\D/g, "");
    for (var i = 0; i < PHONE_DIAL_CODES.length; i++) {
      var dial = PHONE_DIAL_CODES[i][0];
      if (digits.indexOf(dial) === 0) {
        return {
          dial: dial,
          iso: PHONE_DIAL_CODES[i][1],
          national: digits.slice(dial.length)
        };
      }
    }
    return null;
  }
  function fireInputEvents(inp) {
    asProgrammaticEdit(function () {
      inp.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      inp.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    });
  }
  // Both phone selects answer to this: the student widget's options carry the
  // bare ISO while HubSpot's own have worn several shapes ("au", "AU_61"), so
  // the match tries every one rather than betting on today's format.
  function selectPhoneCountryOption(select, parts) {
    var matched = false;
    Array.prototype.forEach.call(select.options, function (opt) {
      if (matched) return;
      var v = (opt.value || "").toLowerCase();
      if (v === parts.iso || v === parts.dial || v === "+" + parts.dial || v.indexOf(parts.iso + "_") === 0 || v.indexOf("_" + parts.dial) !== -1) {
        select.value = opt.value;
        matched = true;
      }
    });
    return matched;
  }
  function setPhoneValue(selector, value) {
    if (!value) return;
    value = String(value).trim();
    if (!value) return;
    var el = q(selector);
    if (!el) return;
    // A prefill can land before the widgets exist (the student control is
    // built from an observer callback); both builders are idempotent, so
    // raising them here lets the write below reach every box in one pass
    // instead of leaning on a later sync to carry it over.
    enhanceStudentPhoneField();
    enhancePhoneBoxes();
    var wrap = fieldWrapper(el) || el.parentElement;
    var select = wrap ? wrap.querySelector("select") : null;
    var parts = splitE164(value);
    if (select && parts && selectPhoneCountryOption(select, parts)) {
      fireInputEvents(select);
      Array.prototype.forEach.call(wrap.querySelectorAll("input"), function (inp) {
        // HubSpot's own widget: the hidden input carries the full E.164 value
        // for submission. The visible proxy shows the national number alone —
        // never a dial code, that lives on the select — and its input event
        // recomposes "+dial national" onto the real box, so the direct write
        // to the real box is the same value the sync settles on.
        if (inp.type === "hidden") {
          inp.value = value;
        } else if (inp.classList.contains(PHONE_PROXY_CLASS)) {
          inp.value = parts.national;
        } else {
          inp.value = "+" + parts.dial + " " + parts.national;
        }
        fireInputEvents(inp);
      });
      return;
    }
    el.value = value;
    fireInputEvents(el);
    el.dispatchEvent(new Event("blur", {
      bubbles: true
    }));
  }
  // Student Phone Number lives in the Contact Type dependent group, so it can
  // still be absent when the prefetch response lands — same retry shape as
  // setTextWhenPresent, but through the phone-aware setter.
  function setPhoneValueWhenPresent(selector, value, tries) {
    if (!value) return;
    if (q(selector)) {
      setPhoneValue(selector, value);
      return;
    }
    if (tries <= 0) return;
    setTimeout(function () {
      setPhoneValueWhenPresent(selector, value, tries - 1);
    }, 150);
  }
  // PREFILLED FIELD LOCK — a student_id link resolves to a HubSpot record by
  // its email address; letting that address be edited would point the whole
  // submission (and every check built on the email) at a different record than
  // the one the link named. Locked with readOnly rather than disabled because
  // HubSpot's serializer drops disabled inputs, which would strip the value
  // from the submission and trip the required-field gate on a field the
  // student can no longer type into. The injected :disabled styling is shared
  // so it still reads as untouchable. Only fields the prefetch actually filled
  // are locked — an empty student email stays editable. HubSpot re-renders
  // replace the node, so the watchContactFields observer re-asserts the lock.
  // Each lock remembers the address that belongs in the box, not just which
  // box to lock. HubSpot's React embed can re-render an input after the
  // single-shot fill, swapping in a fresh blank node — and the observer that
  // re-asserts the lock would otherwise seal that blank in as an uneditable
  // empty required field. With the value stored, enforcement heals the box
  // first; and a box that still holds nothing is never locked at all.
  //
  // Location and Year Level are locked the same way (Amrit, 22 Aug 2026), but
  // a <select> needs different handling in two places, so each lock reads its
  // kind off the live node rather than carrying one:
  //
  //   - readOnly does nothing to a <select> and disabled would drop the value
  //     from the submission, so a locked select is taken out of reach instead
  //     — pointer-events off, out of the tab order, aria-disabled — with a
  //     change guard that puts a *trusted* change back. Untrusted changes are
  //     the form's own (see below), and those are allowed through;
  //   - it is never healed. The email heal exists because HubSpot re-renders
  //     blank the box, but a blank select is usually deliberate:
  //     evaluateIntakeYearDependents clears the year level when the intake
  //     year switches, and evaluateYearLevelOptions clears an answer that has
  //     stopped being eligible. Healing would put an invalid answer straight
  //     back. So a blank merely unlocks, and the lock retires for good only
  //     once the box holds something the link did not put there — otherwise
  //     re-locking would seal in whatever the student picked instead.
  var prefilledFieldLocks = [];
  // True while the form on screen is a live mirror of the HubSpot record the
  // URL named. The student's first own edit ends that: the form now shows
  // *their* state, the draft carries it, and student_id comes off the URL so
  // a refresh restores the edits instead of re-fetching the record over them.
  var prefillSessionLive = false;
  var SELECT_LOCK_BOUND_ATTR = "data-contour-select-lock";
  function recordPrefilledFieldLock(selector, value) {
    value = String(value || "").trim();
    if (!value) return;
    for (var i = 0; i < prefilledFieldLocks.length; i++) {
      if (prefilledFieldLocks[i].selector === selector) {
        prefilledFieldLocks[i].value = value;
        return;
      }
    }
    prefilledFieldLocks.push({ selector: selector, value: value });
  }
  function unlockPrefilledInput(input, lock) {
    lock.active = false;
    if (input.readOnly) {
      input.readOnly = false;
      input.removeAttribute("aria-readonly");
    }
    input.removeAttribute("aria-disabled");
    input.removeAttribute("tabindex");
    input.classList.remove("contour-prefill-locked");
  }
  // A locked select still has to submit its value, so it cannot be disabled —
  // it is put out of reach instead. The change guard is belt and braces behind
  // that, and stands down whenever the lock is not currently holding: a select
  // the form cleared is the student's to answer, and snapping their answer
  // back to the record's would be the worst version of this feature.
  function lockPrefilledSelect(select, lock) {
    if (select.getAttribute(SELECT_LOCK_BOUND_ATTR) !== "1") {
      select.setAttribute(SELECT_LOCK_BOUND_ATTR, "1");
      select.addEventListener("change", function (e) {
        // The form's own writes arrive untrusted (this file dispatches them by
        // hand) and are allowed to land — that is how the intake-year switch
        // clears a year level that has stopped being answerable.
        if (!e.isTrusted || !lock.active) return;
        if ((select.value || "") === lock.value) return;
        setSelectOrTextValue(lock.selector, lock.value);
      });
    }
    lock.active = true;
    if (select.classList.contains("contour-prefill-locked")) return;
    select.setAttribute("aria-disabled", "true");
    select.setAttribute("tabindex", "-1");
    select.classList.add("contour-prefill-locked");
  }
  function enforcePrefilledFieldLock() {
    prefilledFieldLocks.forEach(function (lock) {
      if (lock.released) return;
      var input = q(lock.selector);
      if (!input) return;
      var current = (input.value || "").trim();
      if (input.tagName === "SELECT") {
        // Blank only unlocks, and never releases: a React re-render can empty
        // a select for a beat, and releasing on that would drop the lock for
        // the rest of the visit. It comes back the moment the value does.
        if (current === "") {
          unlockPrefilledInput(input, lock);
          return;
        }
        // Holding something other than what the link supplied means the
        // answer is now the student's — after an intake switch cleared it, or
        // from a restored draft. Retire the lock rather than seal theirs in.
        if (current !== lock.value) {
          lock.released = true;
          unlockPrefilledInput(input, lock);
          return;
        }
        lockPrefilledSelect(input, lock);
        return;
      }
      if (current === "") {
        // A re-render emptied the box (or the fill never landed on this
        // node). Put the address back before deciding anything about
        // locking — events included, so HubSpot's own state follows.
        setSelectOrTextValue(lock.selector, lock.value);
        current = ((q(lock.selector) || input).value || "").trim();
      }
      // Never lock a blank box: an uneditable empty required field is a
      // dead end nobody can type their way out of.
      if (current === "") {
        unlockPrefilledInput(input, lock);
        return;
      }
      if (input.readOnly) return;
      lock.active = true;
      input.readOnly = true;
      input.setAttribute("aria-readonly", "true");
      input.classList.add("contour-prefill-locked");
    });
  }
  function applyPrefill(contact, guardian, associatedStudent, lockPrefilled) {
    reopenClosedIntakeOnRecord(contact);
    var contactType = contact.contact_type;
    // "Parent" records use the same flow as "Guardian" — the form radio only
    // knows Student/Guardian.
    var isGuardianFlow = contactType === "Guardian" || contactType === "Parent";
    if (contactType === "Student" || isGuardianFlow) {
      var radioValue = isGuardianFlow ? "Guardian" : "Student";
      qAll(FIELD_SELECTORS.contactType).forEach(function (radio) {
        if (radio.value === radioValue) setCheckboxChecked(radio, true);
      });
      updateGuardianFieldLabels();
    }
    // Emails fill from the canonical `email` property ONLY. `email_2` is just
    // whatever the form's visible email box carried in the last submission —
    // a guardian-flow submission writes the GUARDIAN's address into the
    // student record's email_2 — so it can't be trusted as anyone's own
    // address, and locking it would bind the submission to the wrong record
    // (Faraz's + Amrit's reports, 22 Aug 2026). An empty email leaves the
    // field blank and editable: recordPrefilledFieldLock skips empty values.
    if (isGuardianFlow) {
      setSelectOrTextValue('[name="firstname"]', contact.firstname);
      setSelectOrTextValue('[name="lastname"]', contact.lastname);
      setSelectOrTextValue(FIELD_SELECTORS.emailTemp, contact.email);
      setPhoneValue('[name="phone"]', contact.phone);
      var s = associatedStudent || {
        firstname: contact.student_first_name,
        lastname: contact.student_last_name,
        email: contact.student_email,
        phone: contact.student_phone_number || contact.student_phone
      };
      setTextWhenPresent('[name="student_first_name"]', s.firstname, 10);
      setTextWhenPresent('[name="student_last_name"]', s.lastname, 10);
      setTextWhenPresent('[name="student_email"]', s.email, 10);
      setPhoneValueWhenPresent(FIELD_SELECTORS.studentPhone, s.phone, 10);
      if (lockPrefilled) {
        recordPrefilledFieldLock(FIELD_SELECTORS.emailTemp, contact.email);
        recordPrefilledFieldLock(FIELD_SELECTORS.studentEmail, s.email);
      }
    } else {
      setSelectOrTextValue('[name="firstname"]', contact.firstname);
      setSelectOrTextValue('[name="lastname"]', contact.lastname);
      setSelectOrTextValue(FIELD_SELECTORS.emailTemp, contact.email);
      setPhoneValue('[name="phone"]', contact.phone);
      if (lockPrefilled) {
        recordPrefilledFieldLock(FIELD_SELECTORS.emailTemp, contact.email);
      }
    }
    setSelectOrTextValue(FIELD_SELECTORS.location, contact.state_territory_country);
    // Conditional on the location above, so it lands a beat later — retry the
    // way the other dependent fields do. The injected select mirrors it.
    setTextWhenPresent(FIELD_SELECTORS.region, contact.state, 10);
    setCountryWhenPresent(contact.country_dropdown, 10);
    setSelectOrTextValue(FIELD_SELECTORS.intakeYear, contact.which_year_are_you_interested_in_tutoring_for_);
    setSelectOrTextValue(FIELD_SELECTORS.yearLevel, contact.year_level);
    // Location and Year Level come from the record the link named, and the
    // whole page below them — eligible programs, the subject list, the campus
    // list, whether a school is asked for at all — is derived from that pair.
    // Intake Year is deliberately left open: it is the one thing a returning
    // student is most likely to be here to change.
    if (lockPrefilled && featureEnabled("lockPrefilledStudyFields")) {
      recordPrefilledFieldLock(FIELD_SELECTORS.location, contact.state_territory_country);
      recordPrefilledFieldLock(FIELD_SELECTORS.yearLevel, contact.year_level);
    }
    if (contact.school_text) {
      setSelectOrTextValue(FIELD_SELECTORS.schoolText, contact.school_text);
      setSelectOrTextValue(FIELD_SELECTORS.schoolCode, contact.school_code || "");
      setSelectOrTextValue(FIELD_SELECTORS.acaraId, contact.acara_id || "");
      setSelectOrTextValue(FIELD_SELECTORS.lmsSchoolId, contact.lms_school_id || "");
      var schoolInput = q(FIELD_SELECTORS.schoolText);
      if (schoolInput) setTimeout(function () {
        schoolInput.dispatchEvent(new Event("blur"));
      }, 200);
    }
    pendingPrefill = {
      programs: splitMultiValue(contact.program_interest),
      subjects: splitMultiValue(contact.web_form__interested_subject),
      campuses: splitMultiValue(contact.web_form__preferred_campuses)
    };
    applyPendingPrefill();
    setSelectOrTextValue(FIELD_SELECTORS.referral, contact.referral);
    enforcePrefilledFieldLock();
  }
  var prefillWantsSectionsOpen = false;
  function openSectionsForPrefill() {
    if (!prefillWantsSectionsOpen) return;
    if (!sectionsReady) return;
    revealAllSections({
      pinOpen: true,
      // The link goes to students who have already signed up and is there to
      // add subjects, so that is the card it opens on. The rest of the form is
      // theirs to correct — every card unlocks, none is forced open, and
      // anything the record left blank is still caught at submission
      // (Angad, 23 Aug 2026).
      stepOpenId: "programs"
    });
  }
  function stripStudentIdFromUrl() {
    if (!window.history || typeof window.history.replaceState !== "function") return;
    // Only the student_id pair goes; anything else on the URL (?type=internal,
    // campaign tags) must survive.
    var remaining = window.location.search.replace(/^\?/, "").split("&").filter(function (pair) {
      return pair !== "" && pair.split("=")[0] !== STUDENT_ID_PARAM;
    });
    var url = window.location.pathname + (remaining.length ? "?" + remaining.join("&") : "") + window.location.hash;
    window.history.replaceState(null, "", url);
  }
  function getUrlParam(name, anyCase) {
    var match = new RegExp("[?&]" + name + "=([^&#]*)", anyCase ? "i" : "").exec(window.location.search);
    return match ? decodeURIComponent(match[1].replace(/\+/g, " ")) : "";
  }
  // A referral partner's link carries their code:
  // /free-trial?REFERRALCODE=CONTOUR123. The field it lands in is hidden on
  // the form, so the link is its only source — nobody can type one in without
  // one. Read case-insensitively because the parameter is hand-written into
  // campaign links (Amrit, 20 Sep 2026).
  var REFERRAL_CODE_PARAM = "REFERRALCODE";
  var REFERRAL_CODE_LINKED_CLASS = "contour-referral-code--from-link";
  var REFERRAL_CODE_BADGE_CLASS = "contour-referral-code__badge";
  function referralCodeFromUrl() {
    return getUrlParam(REFERRAL_CODE_PARAM, true).trim();
  }
  // Silently filling a hidden field leaves the visitor with no way to tell
  // whether their partner's link worked, so a link that carries a code brings
  // the row out of hiding with the code in it. Answering a question they were
  // never asked needs a word about where the answer came from — hence the
  // badge on the value (Amrit, 20 Sep 2026).
  function injectReferralCodeStyles() {
    if (document.getElementById("contour-referral-code-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-referral-code-styles";
    var box = ".hs-form ." + REFERRAL_CODE_LINKED_CLASS + " .input";
    var badge = ".hs-form ." + REFERRAL_CODE_BADGE_CLASS;
    style.textContent = "" +
      // The pill rides inside the field box rather than up on the label row,
      // where it read as a stray button floating off the corner of the form.
      // Sitting on the value it is talking about, it is a state badge on that
      // one answer and can be taken in without moving the eye (Amrit, 20 Sep
      // 2026).
      box + " { position: relative; }" +
      // #005FCC, the blue a picked campus card wears, rather than the navy:
      // navy is what the form's own furniture is made of — section bands,
      // labels, the selected radio — so a navy badge read as more furniture.
      // The medium blue is the colour this form uses for "you chose this"
      // (Amrit, 20 Sep 2026).
      badge + " { position: absolute; top: 50%; right: 14px; transform: translateY(-50%); pointer-events: none; padding: 4px 12px; border-radius: 999px; background: #005FCC; color: #FFFFFF; font: inherit; font-size: 12px; font-weight: 700; line-height: 1.5; letter-spacing: 0.01em; white-space: nowrap; }" +
      // The badge overlays the box, so the value needs a lane of its own to
      // end in — a long code would otherwise run under the blue.
      box + " .hs-input { padding-right: 104px !important; }";
    document.head.appendChild(style);
  }
  // Idempotent by design: the init retry below calls it against a form that
  // HubSpot is still hydrating, and refreshDerivedFieldState calls it again
  // after every re-render that could have taken the row back out.
  function syncReferralCodeField() {
    var code = referralCodeFromUrl();
    if (!code) return;
    var field = q(FIELD_SELECTORS.referralCodeEntered);
    if (!field) return;
    // A property marked hidden in HubSpot comes down as <input type="hidden">,
    // which has no box to show a code in however visible its row is. The type
    // flips before the value goes in, since a type change can drop it.
    if (field.type === "hidden") field.type = "text";
    if (field.value !== code) setSelectOrTextValue(FIELD_SELECTORS.referralCodeEntered, code);
    injectReferralCodeStyles();
    var wrap = fieldWrapper(field);
    if (wrap) wrap.classList.add(REFERRAL_CODE_LINKED_CLASS);
    // Re-created rather than moved if a re-render took the box with it —
    // this runs on every refresh pass.
    var box = wrap ? wrap.querySelector(".input") : null;
    if (box && !box.querySelector("." + REFERRAL_CODE_BADGE_CLASS)) {
      var badge = document.createElement("span");
      badge.className = REFERRAL_CODE_BADGE_CLASS;
      badge.textContent = "Applied";
      box.appendChild(badge);
    }
    // Brings the row's own fieldset back with it — the field is the only one
    // in that row, so HubSpot's hidden flag had collapsed the whole thing.
    showFieldWrapper(field);
  }
  function applyReferralCodeFromUrl(tries) {
    if (tries === undefined) tries = 8;
    if (!referralCodeFromUrl()) return;
    // Same hydration race as defaultContactTypeToStudent: HubSpot re-renders
    // just after onFormReady and drops a synchronous write, so the value goes
    // in on a delay and is put back on every pass that finds it gone.
    setTimeout(function () {
      syncReferralCodeField();
      if (tries > 0) applyReferralCodeFromUrl(tries - 1);
    }, 250);
  }
  function renderRestoreBanner(options) {
    var existing = formRoot.querySelector("#contour-prefill-banner");
    if (existing) existing.parentNode.removeChild(existing);
    var banner = document.createElement("div");
    banner.id = "contour-prefill-banner";
    banner.className = "contour-prefill-banner";
    var badge = document.createElement("span");
    badge.className = "contour-prefill-banner__badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" xmlns="http://www.w3.org/2000/svg"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    banner.appendChild(badge);
    var content = document.createElement("div");
    content.className = "contour-prefill-banner__content";
    var title = document.createElement("p");
    title.className = "contour-prefill-banner__title";
    title.textContent = options.title;
    content.appendChild(title);
    var text = document.createElement("p");
    text.className = "contour-prefill-banner__text";
    text.textContent = options.text;
    content.appendChild(text);
    var resetLink = document.createElement("a");
    resetLink.href = "#";
    resetLink.className = "contour-prefill-banner__reset";
    resetLink.textContent = options.linkText;
    resetLink.addEventListener("click", function (e) {
      e.preventDefault();
      resetToBlankForm();
    });
    content.appendChild(resetLink);
    banner.appendChild(content);
    formRoot.insertBefore(banner, formRoot.firstChild);
  }
  // A DOM-level reset fights HubSpot's internal form state (radios get
  // restored on re-render) — reloading without the student_id param
  // guarantees a pristine blank form. The saved draft goes with it, or the
  // reload would put the same answers straight back.
  function resetToBlankForm() {
    draftLocked = true;
    clearDraft();
    if (recognitionRequested) setTabFlag(RECOGNITION_DECLINED_KEY);
    window.location.href = window.location.pathname + campaignQuery();
  }
  function renderPrefillBanner(fullName) {
    renderRestoreBanner({
      title: fullName ? "Welcome back, " + fullName : "Welcome back",
      text: "We've filled in your details from your last signup. Please check them before you submit.",
      linkText: "Not you, or starting fresh? Clear the form"
    });
  }
  // The local draft's own banner. Worded to say where the answers came from
  // and that nothing has been sent: a form that fills itself in with no
  // explanation reads either as a bug or as us knowing more than we should.
  function firstNameFromDraft(values) {
    var name = values && values.firstname;
    if (Array.isArray(name)) name = name[0];
    return String(name || "").trim();
  }
  function renderDraftBanner(firstName) {
    renderRestoreBanner({
      title: firstName ? "Picked up where you left off, " + firstName : "Picked up where you left off",
      text: "We saved what you'd started on this device and filled it back in. Nothing has been sent to us yet, so take a look and finish whenever you're ready.",
      linkText: "Starting fresh? Clear the form"
    });
  }
  function defaultContactTypeToStudent(tries) {
    if (tries === undefined) tries = 8;
    // HubSpot's embed hydrates/re-renders right after onFormReady and wipes a
    // synchronous click — select on a delay and verify it stuck, retrying
    // against fresh nodes.
    setTimeout(function () {
      var radios = qAll(FIELD_SELECTORS.contactType);
      if (radios.length === 0 || radios.some(function (r) {
        return r.checked;
      })) return;
      radios.forEach(function (radio) {
        if (radio.value === "Student") setCheckboxChecked(radio, true);
      });
      updateGuardianFieldLabels();
      if (tries > 0) defaultContactTypeToStudent(tries - 1);
    }, 250);
  }
  // Disclosure starts only once the form is settled and in its final shape:
  // before the prefetch resolves every field is still empty, and opening on
  // that would collapse a returning student's fully answered form.
  function startFormPresentation() {
    startSections();
    playFormEntrance();
  }
  /* =========================================================
     LINK PRESETS — a campaign link answers the intake year and the location
     -----------------------------------------------------------
     ?preset_year=2027&preset_location=NSW sets those two answers and takes
     both questions off the page (Luke, 6 Oct 2026: NSW Mainstage attendees,
     and state-targeted ads such as VIC). It is the same form, the same
     fields and the same submission: the values go into HubSpot's own selects
     through the setter the pre-fill uses, so every list worked out from them
     (programs, subjects, campuses, year levels) comes out exactly as it does
     for a visitor who picked them, and SV2 receives the field values a
     manual pick sends.

     Rules:
       - only values the form itself offers are taken. The year must be one of
         the intake select's options. The location must be an Australian state
         or territory, or New Zealand: the options that open no follow-up
         question (United Kingdom and International each open another field,
         which a hidden answer would strand). Anything else is ignored and the
         question stays on the page;
       - parameter names and values are matched case-insensitively, since they
         are hand-written into campaign links;
       - a preset beats a remembered draft: the link is the newer, deliberate
         answer. On a pre-fill link it is written into the record before the
         record is applied, so Year Level lands against the right intake;
       - a pre-fill record that names a DIFFERENT location wins: its answer
         stands, the location stays on the page (locked as a pre-fill locks it)
         and only the year is preset;
       - hidden with a class rather than an inline display, because the section
         cards put back inline display values they recorded earlier. HubSpot
         re-renders hand back fresh nodes, so the section passes and the
         contact observer re-apply the class, and put the value back if a
         re-render blanked it.
     ========================================================= */
  var PRESET_YEAR_PARAM = CAMPAIGN_YEAR_PARAM;
  var PRESET_LOCATION_PARAM = CAMPAIGN_LOCATION_PARAM;
  var PRESET_HIDDEN_CLASS = "contour-preset-hidden";
  // On the year-level row when a preset hides Location's: see enforceLinkPresets.
  var PRESET_SOLO_CLASS = "contour-preset-solo";
  var PRESET_LOCATIONS = CAMPAIGN_LOCATIONS;
  var linkPresets = null;
  var linkPresetsApplied = false;
  // False once a pre-fill record names a location other than the preset.
  var linkPresetLocationHeld = true;
  var enforcingLinkPresets = false;
  // Bounds the settle passes a heal can start (see enforceLinkPresets).
  var linkPresetSettles = 0;
  function presetOptionValue(select, wanted) {
    if (!select || !select.options || !wanted) return "";
    var target = String(wanted).trim().toLowerCase();
    for (var i = 0; i < select.options.length; i++) {
      var value = select.options[i].value;
      if (value && value.trim().toLowerCase() === target) return value;
    }
    return "";
  }
  function readLinkPresets() {
    if (linkPresets) return linkPresets;
    var presets = {};
    var year = presetOptionValue(q(FIELD_SELECTORS.intakeYear), getUrlParam(PRESET_YEAR_PARAM, true));
    if (year && !intakeYearClosed(year)) presets.intakeYear = year;
    var asked = getUrlParam(PRESET_LOCATION_PARAM, true).trim().toLowerCase();
    var allowed = PRESET_LOCATIONS.filter(function (value) {
      return value.toLowerCase() === asked;
    })[0];
    var location = allowed ? presetOptionValue(q(FIELD_SELECTORS.location), allowed) : "";
    if (location) presets.location = location;
    linkPresets = presets;
    return presets;
  }
  function hasLinkPresets() {
    var presets = readLinkPresets();
    return !!(presets.intakeYear || presets.location);
  }
  // Called with the fetched record before applyPrefill, see initPrefetchFromUrl.
  function presetPrefillRecord(contact) {
    if (!contact || !hasLinkPresets()) return;
    if (linkPresets.intakeYear) contact.which_year_are_you_interested_in_tutoring_for_ = linkPresets.intakeYear;
    if (!linkPresets.location) return;
    var own = String(contact.state_territory_country || "").trim();
    if (!own) contact.state_territory_country = linkPresets.location;
    else if (own.toLowerCase() !== linkPresets.location.toLowerCase()) linkPresetLocationHeld = false;
  }
  function injectPresetStyles() {
    if (document.getElementById("contour-preset-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-preset-styles";
    // Academic Details is a two-column grid on desktop that pins Location to
    // the left and Year Level to the right (INTAKE YEAR GATE styles). With
    // Location hidden, Year Level spans both columns and fills its row, like
    // every other single-field row in the card. Without the grid (phones)
    // the row already stacks full width, so only the width rule applies.
    style.textContent = "." + PRESET_HIDDEN_CLASS + "{display:none !important}" +
      ".hs-form .contour-section-box__content-inner > fieldset." + PRESET_SOLO_CLASS + "{grid-column:1 / -1 !important}" +
      ".hs-form fieldset." + PRESET_SOLO_CLASS + " > .hs-form-field:not(." + PRESET_HIDDEN_CLASS + "){width:100% !important;float:none !important;padding-right:0 !important}";
    document.head.appendChild(style);
  }
  function markPresetHidden(wrap) {
    if (!wrap) return;
    if (!wrap.classList.contains(PRESET_HIDDEN_CLASS)) wrap.classList.add(PRESET_HIDDEN_CLASS);
    // The row too when the field is all it holds, or its empty line box stays.
    var row = wrap.closest ? wrap.closest("fieldset[class*=form-columns-]") : null;
    if (row && row.querySelectorAll("." + FIELD_WRAPPER_CLASS).length === 1 && !row.classList.contains(PRESET_HIDDEN_CLASS)) row.classList.add(PRESET_HIDDEN_CLASS);
  }
  function enforceLinkPresets() {
    if (!linkPresetsApplied || enforcingLinkPresets || !formRoot) return;
    enforcingLinkPresets = true;
    var wrote = false;
    try {
      if (linkPresets.intakeYear) {
        var year = q(FIELD_SELECTORS.intakeYear);
        if (year && year.value !== linkPresets.intakeYear) {
          setSelectOrTextValue(FIELD_SELECTORS.intakeYear, linkPresets.intakeYear);
          wrote = true;
        }
        if (year) markPresetHidden(fieldWrapper(year));
        var gate = formRoot.querySelector("." + INTAKE_GATE_CLASS);
        if (gate && !gate.classList.contains(PRESET_HIDDEN_CLASS)) gate.classList.add(PRESET_HIDDEN_CLASS);
      }
      if (linkPresets.location && linkPresetLocationHeld) {
        var location = q(FIELD_SELECTORS.location);
        if (location && location.value !== linkPresets.location) {
          setSelectOrTextValue(FIELD_SELECTORS.location, linkPresets.location);
          wrote = true;
        }
        if (location) markPresetHidden(fieldWrapper(location));
        // Year Level's row loses its partner column: span it. Re-applied on
        // every pass, since a HubSpot re-render hands back a fresh fieldset.
        var yearLevel = q(FIELD_SELECTORS.yearLevel);
        var yearRow = yearLevel && yearLevel.closest ? yearLevel.closest("fieldset") : null;
        if (yearRow && !yearRow.classList.contains(PRESET_SOLO_CLASS)) yearRow.classList.add(PRESET_SOLO_CLASS);
      }
    } finally {
      enforcingLinkPresets = false;
    }
    // HubSpot's React form commits a select's new value a beat after the
    // change event, and a change on one select re-renders the others from the
    // state it has so far. So the evaluators that ran inside these writes can
    // have read the OTHER answer blank (the location's listener reading the
    // year mid-commit, which disables Year Level), and React then restores the
    // value without an event, leaving that verdict stale. The pre-fill path
    // meets the same thing; this is its answer: re-run the derived state once
    // React has settled. Bounded, so a form that keeps fighting cannot loop.
    if (wrote && linkPresetSettles < 8) {
      linkPresetSettles++;
      scheduleDerivedStateRefresh();
    }
  }
  function applyLinkPresets() {
    if (!hasLinkPresets()) return;
    linkPresetsApplied = true;
    injectPresetStyles();
    enforceLinkPresets();
    if (linkPresets.intakeYear) syncIntakeYearGate();
    scheduleDerivedStateRefresh();
    // HubSpot's embed re-renders shortly after the form is ready and can drop
    // a value written now (see defaultContactTypeToStudent): checked again.
    [250, 600, 1200, 2500].forEach(function (ms) {
      setTimeout(enforceLinkPresets, ms);
    });
  }
  /* =========================================================
     CAMPAIGN VISIT — a preset link opens clean
     -----------------------------------------------------------
     A visitor who has ever used the form on this device has a draft (see
     LOCAL DRAFT CACHE), and restoring it on a campaign link would put their
     old answers back over the link's: another year, another state, another
     child's name. So the first load of a campaign link in a tab deletes the
     stored draft and restores nothing, and the saved-draft banner is never
     shown on a campaign link.

     The visit is remembered for the tab (sessionStorage) and every draft it
     saves is stamped with it, so a refresh of that same tab keeps what was
     typed there — a phone that reloads the page mid-form loses nothing, and
     a personal link, whose student_id leaves the URL at the first edit,
     comes back with its locks as it always has. Anything else is not this
     visit's and is deleted: a draft from an earlier visit, from another tab
     or from another campaign. Without sessionStorage every load is a new
     visit, which only ever errs towards clean.
     ========================================================= */
  var CAMPAIGN_SESSION_KEY = "contour_form1_campaign";
  // "<year>|<location>#<tab>" on a campaign link, "" everywhere else.
  var campaignTag = "";
  function beginCampaignSession() {
    if (!hasLinkPresets()) return;
    var signature = (linkPresets.intakeYear || "") + "|" + (linkPresets.location || "");
    var held = "";
    try {
      held = window.sessionStorage.getItem(CAMPAIGN_SESSION_KEY) || "";
    } catch (err) {
      held = "";
    }
    if (held.split("#")[0] === signature) {
      campaignTag = held;
    } else {
      campaignTag = signature + "#" + Math.random().toString(36).slice(2, 10);
      try {
        window.sessionStorage.setItem(CAMPAIGN_SESSION_KEY, campaignTag);
      } catch (err) { }
    }
    var entry = readDraft();
    if (entry && entry.campaign !== campaignTag) clearDraft();
  }
  // "Clear the form" on a campaign link stays on that campaign.
  function campaignQuery() {
    if (!campaignTag) return "";
    var kept = window.location.search.replace(/^\?/, "").split("&").filter(function (pair) {
      var name = decodeURIComponent(pair.split("=")[0] || "").toLowerCase();
      return name === PRESET_YEAR_PARAM || name === PRESET_LOCATION_PARAM;
    });
    return kept.length ? "?" + kept.join("&") : "";
  }
  function initPrefetchFromUrl() {
    beginCampaignSession();
    if (!urlPrefetchPromise) {
      // No record to fetch, so a local draft is the best answer we have.
      // Restore before the default is applied: a stored contact type has to
      // win over the Student fallback.
      initDraftRestore();
      applyLinkPresets();
      defaultContactTypeToStudent();
      startFormPresentation();
      return;
    }
    showFormLoader();
    urlPrefetchPromise.then(function (data) {
      var prefilled = !!(data && data.found && data.contact);
      if (prefilled) {
        prefillSessionLive = true;
        beginPrefillLinkSession();
        prefetchedTrialSubjectCodes = data.trialSubjectCodes || [];
        prefetchedEnrolledSubjectCodes = data.enrolledSubjectCodes || [];
        // A student_id link is sent to people already on the books, and the
        // intake-year option is missing from most of their records — so where
        // the record does not name a year, the link itself is the answer:
        // they are here for the coming intake (Amrit, 7 Sep 2026). Written
        // into the record before applyPrefill so Year Level, which reads
        // "year level in <intake>", lands on an enabled select in the usual
        // order rather than being cleared for want of an intake.
        presetPrefillRecord(data.contact);
        fillIntakeYearForPrefillRecord(data.contact);
        applyPrefill(data.contact, data.guardian, data.associatedStudent, true);
        // Only on the Student flow: on the Guardian flow data.guardian is the
        // visitor themselves, and applyPrefill has just put them in their own
        // fields.
        if (data.contact.contact_type !== "Guardian" && data.contact.contact_type !== "Parent") {
          applyAddGuardianRecord(data.guardian, data.guardianCount);
        }
        // The record filled the whole form in one go, so every card opens and
        // stays open — see revealAllSections. Set here rather than inside
        // applyPrefill, which the draft restore also calls: a restored draft
        // brings its own remembered open/folded state and must keep it.
        prefillWantsSectionsOpen = true;
        // Whose ANSWERS win is settled — the record's. Which cards are open
        // is a separate question, and the answer to that one is still the
        // visitor's: a card they folded on the last visit through this same
        // link stays folded, because pinOpen stands down for anything in the
        // hand-collapsed map (Amrit, 23 Aug).
        restoreSectionBoxStateFromDraft();
        openSectionsForPrefill();
        var fullName = ((data.contact.firstname || "") + " " + (data.contact.lastname || "")).trim();
        renderPrefillBanner(fullName);
        if (prefetchedTrialSubjectCodes.length > 0 || prefetchedEnrolledSubjectCodes.length > 0) {
          setFieldLabelText("interestedSubjects", "Additional Subjects");
        }
        // The same React-settle refresh the draft path needs (see
        // refreshDerivedFieldState) — it also folds the trialling/enrolled
        // codes into the subject list now that they are known.
        refreshDerivedFieldState();
        scheduleDerivedStateRefresh();
      } else {
        if (data && !data.found) {
          // The server answered and the record is definitively gone, so the
          // link is a dud. Take the parameter off the URL (no reload) so a
          // refresh or a copied address behaves as a normal visit instead of
          // re-asking for a contact that is not there. A network failure or
          // timeout keeps the parameter: the record may exist, and a refresh
          // should get to try again.
          stripStudentIdFromUrl();
        }
        // The link named a contact we could not fetch. Fall back to whatever
        // was typed on this browser rather than to a blank form.
        initDraftRestore();
      }
      // The fetch failed or timed out, so the record's own answer is unknown
      // but the link still says who this is: where the draft did not name a
      // year either, the coming intake is the answer (see above). A record
      // the server said is gone is a dud link and gets no default.
      if (data === null) defaultIntakeYearForPrefillLink();
      applyLinkPresets();
      // Prefill takes precedence (Guardian/Parent records select Guardian);
      // anything else — no record, unknown contact_type — defaults to Student.
      defaultContactTypeToStudent();
      hideFormLoader();
      startFormPresentation();
    });
  }
  /* =========================================================
     LOCAL DRAFT CACHE — the form remembers what was typed
     ---------------------------------------------------------
     Answers are mirrored into localStorage as they are given, and put back on
     the next visit from the same browser. A form this long gets abandoned
     part-way on a phone — a tab dies, a link is followed, the page is
     refreshed — and until now that meant starting from the first question
     again (Amrit, 20 Aug 2026).

     Three rules keep it honest:
       - only the student's own typing is saved, which takes both `isTrusted`
         (to rule out the events this file dispatches by hand) and the
         programmatic-edit counter (to rule out the browser's own events, which
         setCheckboxChecked raises through click()). Without the pair, the URL
         prefetch's answers would be written straight back as a local draft;
       - a HubSpot record beats a local draft. A student_id link is a
         deliberate "this is who I am", so the draft stands aside for it;
       - consent is never remembered, and internal sessions are never saved at
         all — a shared reception browser must not carry one family's details
         into the next signup.
     ========================================================= */
  var DRAFT_STORAGE_KEY = "contour_form1_draft";
  // Bumped when the stored shape changes, which discards every draft written
  // by an older build rather than trying to interpret it.
  var DRAFT_VERSION = 1;
  // Long enough for "I'll finish this once I've asked Mum", short enough that
  // a shared laptop isn't still offering it a month later.
  var DRAFT_TTL_MS = 14 * 24 * 60 * 60 * 1000;
  var DRAFT_SAVE_DEBOUNCE_MS = 400;
  // Ticking the consent box is a legal act and has to be done afresh every
  // time; the two internal questions only exist for staff, whose sessions are
  // not saved anyway.
  // can_add_more_subjects is derived from the answers, never given, so it is
  // recomputed on restore rather than carried in the draft.
  var DRAFT_SKIP_FIELDS = ["tos_privacy_consent", "how_did_they_contact_us", "signed_up_by", "can_add_more_subjects"];
  // Everything applyPrefill already knows how to put back, so the draft can
  // reuse it wholesale instead of keeping a second copy of the same wiring
  // (the phone widgets and the dependent selects especially).
  var DRAFT_PREFILL_FIELDS = ["web_form_contact_type", "firstname", "lastname", "email_2", "phone", "student_first_name", "student_last_name", "student_email", "student_phone_number", "state_territory_country", "state", "country_dropdown", "which_year_are_you_interested_in_tutoring_for_", "year_level", "school_text", "school_code", "acara_id", "lms_school_id", "program_interest", "web_form__interested_subject", "web_form__preferred_campuses", "referral"];
  var draftLocked = false;
  var draftUserTouched = false;
  var draftSaveTimer = null;
  var draftFieldNamesCache = null;
  var draftStorageResolved = false;
  var draftStorageRef = null;
  // Read off SECTION_DEFS rather than keeping a list of its own: that is
  // already the maintained inventory of every field on the form, so a field
  // added there is remembered without a second edit here.
  function draftFieldNames() {
    if (draftFieldNamesCache) return draftFieldNamesCache;
    var names = [];
    SECTION_DEFS.forEach(function (def) {
      def.fields.forEach(function (name) {
        if (DRAFT_SKIP_FIELDS.indexOf(name) !== -1) return;
        if (names.indexOf(name) === -1) names.push(name);
      });
    });
    draftFieldNamesCache = names;
    return names;
  }
  // Safari in private mode, and any browser with site storage blocked, throws
  // on access rather than handing back an empty store — and a quota of zero
  // only shows up on the write. Probe once and remember the answer.
  function draftStorage() {
    if (draftStorageResolved) return draftStorageRef;
    draftStorageResolved = true;
    try {
      var store = window.localStorage;
      var probe = DRAFT_STORAGE_KEY + "__probe";
      store.setItem(probe, "1");
      store.removeItem(probe);
      draftStorageRef = store;
    } catch (err) {
      draftStorageRef = null;
    }
    return draftStorageRef;
  }
  function draftCacheEnabled() {
    return featureEnabled("localDraft") && !isInternalMode() && !!draftStorage();
  }
  function readDraft() {
    var store = draftStorage();
    if (!store) return null;
    var raw;
    try {
      raw = store.getItem(DRAFT_STORAGE_KEY);
    } catch (err) {
      return null;
    }
    if (!raw) return null;
    var parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      parsed = null;
    }
    if (!parsed || parsed.v !== DRAFT_VERSION || !parsed.values || !parsed.savedAt) {
      clearDraft();
      return null;
    }
    if (Date.now() - parsed.savedAt > DRAFT_TTL_MS) {
      clearDraft();
      return null;
    }
    return parsed;
  }
  // The parts of a prefilled session the values alone cannot carry: which
  // email boxes are locked, and which subjects the student already has. A
  // draft started on a prefill link stores them so a refresh keeps the email
  // uneditable and the trialled subjects hidden — without them the restored
  // form would reopen both doors the prefill deliberately closed. Absent for
  // ordinary drafts, and old drafts without the key read the same way.
  function draftPrefillMeta() {
    if (!prefillLinkSession && prefilledFieldLocks.length === 0 && prefetchedTrialSubjectCodes.length === 0 && prefetchedEnrolledSubjectCodes.length === 0) {
      return null;
    }
    return {
      // The presentation a pre-fill link put the form into — the contact-type
      // question hidden — outlives the locks and the subject codes: a record
      // with neither still arrived through a link, and a refresh must not
      // hand back the question it answered.
      link: prefillLinkSession,
      // A retired lock is not carried into the draft: the answer in the box is
      // the student's now, and replaying the lock would put the record's back.
      locks: prefilledFieldLocks.filter(function (lock) {
        return !lock.released;
      }).map(function (lock) {
        return { s: lock.selector, v: lock.value };
      }),
      trial: prefetchedTrialSubjectCodes.slice(),
      enrolled: prefetchedEnrolledSubjectCodes.slice(),
      // How many guardians the record already had, and whether the ones in the
      // boxes came from it. Without these a refresh would offer a cross over a
      // guardian who is already associated — and this form cannot undo an
      // association, so the cross would be a lie.
      guardians: addGuardianRecordCount,
      guardianFromRecord: addGuardianPrefilled,
      guardianEmail: addGuardianPrefilledEmail
    };
  }
  // Which cards the visitor had open is part of what they left behind, and it
  // is not derivable from the answers: a completed section collapses by
  // default, so a refresh used to shut a card that had been deliberately
  // reopened. Only the hand-set states are stored — everything else stays
  // derived, so a draft never freezes the automatic behaviour (Amrit, 23 Aug).
  function draftSectionBoxState() {
    var open = Object.keys(sectionBoxManualOpen);
    var collapsed = Object.keys(sectionBoxManualCollapsed);
    if (open.length === 0 && collapsed.length === 0) return null;
    return { open: open, collapsed: collapsed };
  }
  // Reads only the card states out of a stored draft, for the prefill path,
  // where the record supplies the values and the draft is otherwise ignored.
  function restoreSectionBoxStateFromDraft() {
    if (!draftCacheEnabled()) return;
    var entry = readDraft();
    if (!entry) return;
    restoreSectionBoxState(entry.boxes);
    if (entry.programsTouched) programCardsTouched = true;
  }
  function restoreSectionBoxState(boxes) {
    // Both modes honour the hand-set states now: with auto-collapse gone the
    // manual maps are the record of every deliberate fold and reopen, and a
    // refresh puts the cards back the way the visitor left them. Everything
    // else stays derived — completed sections fold to their summaries, the
    // cards still needing answers open (Amrit, 1 Sep 2026).
    if (!boxes) return;
    (boxes.open || []).forEach(function (id) {
      if (SECTION_BOX_IDS[id]) sectionBoxManualOpen[id] = true;
    });
    (boxes.collapsed || []).forEach(function (id) {
      if (SECTION_BOX_IDS[id] && !sectionBoxManualOpen[id]) sectionBoxManualCollapsed[id] = true;
    });
  }
  function writeDraft(values) {
    var store = draftStorage();
    if (!store) return;
    var payload = {
      v: DRAFT_VERSION,
      savedAt: Date.now(),
      values: values
    };
    var prefill = draftPrefillMeta();
    if (prefill) payload.prefill = prefill;
    if (campaignTag) payload.campaign = campaignTag;
    var boxes = draftSectionBoxState();
    if (boxes) payload.boxes = boxes;
    // The visitor having taken over the program cards is not derivable from
    // the ticks: a draft holding two of three programs could be defaults
    // (third ineligible) or a deliberate untick. Without this a refresh
    // re-ticked what they had just removed (Amrit, 21 Sep 2026).
    if (programCardsTouched) payload.programsTouched = true;
    try {
      store.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      // Quota, or storage revoked mid-session. Losing the draft is not worth
      // interrupting the form over.
    }
  }
  function clearDraft() {
    var store = draftStorage();
    if (!store) return;
    try {
      store.removeItem(DRAFT_STORAGE_KEY);
    } catch (err) { }
  }
  // A field that is not in the DOM is left out rather than written as empty:
  // the Student block, the region select and the campus list all come and go
  // with earlier answers, and a field that is currently absent must not erase
  // what was stored for it.
  function collectDraftValues() {
    var values = {};
    draftFieldNames().forEach(function (name) {
      var nodes = qAll('[name="' + name + '"]');
      if (nodes.length === 0) return;
      var togglable = nodes.filter(function (node) {
        return node.type === "checkbox" || node.type === "radio";
      });
      if (togglable.length > 0) {
        var checked = [];
        togglable.forEach(function (node) {
          if (node.checked) checked.push(node.value);
        });
        if (checked.length > 0) values[name] = checked;
        return;
      }
      // For the guardian phone this [name] node is HubSpot's hidden mirror,
      // which is the one holding the full +61… value — exactly what
      // setPhoneValue wants back. Our injected student widget has no mirror
      // and keeps the dial code on the visible input, so both round-trip.
      var value = (nodes[0].value || "").trim();
      if (value === "") return;
      if (name === "phone" || name === "student_phone_number" || name === "guardian_phone") {
        var parts = splitE164(value);
        // Both phone widgets pre-seed a dial code, so a bare "+61" is the
        // empty state rather than an answer.
        if (parts && parts.national === "") return;
      }
      values[name] = value;
    });
    return values;
  }
  // Contact type alone is not an answer worth restoring — it is ticked for the
  // student by default, so a draft holding only that would offer to bring back
  // nothing at all.
  function draftHasAnswers(values) {
    for (var name in values) {
      if (!Object.prototype.hasOwnProperty.call(values, name)) continue;
      if (name !== "web_form_contact_type") return true;
    }
    return false;
  }
  function saveDraftNow() {
    if (draftLocked) return;
    // After a submit HubSpot swaps the form out for its thank-you message.
    // Reading a detached tree would collect nothing and clear a live draft.
    if (!formRoot || (formRoot.isConnected === false)) return;
    var values = collectDraftValues();
    if (draftHasAnswers(values)) writeDraft(values); else clearDraft();
  }
  function scheduleDraftSave() {
    if (draftSaveTimer) clearTimeout(draftSaveTimer);
    draftSaveTimer = setTimeout(function () {
      draftSaveTimer = null;
      saveDraftNow();
    }, DRAFT_SAVE_DEBOUNCE_MS);
  }
  function flushDraftSave() {
    if (!draftUserTouched) return;
    if (draftSaveTimer) {
      clearTimeout(draftSaveTimer);
      draftSaveTimer = null;
    }
    saveDraftNow();
  }
  function draftValuesToContact(values) {
    function first(name) {
      var value = values[name];
      return Array.isArray(value) ? value[0] : value;
    }
    function joined(name) {
      var value = values[name];
      return Array.isArray(value) ? value.join(";") : value;
    }
    return {
      contact_type: first("web_form_contact_type"),
      firstname: values.firstname,
      lastname: values.lastname,
      // applyPrefill reads the canonical email key; the box is named email_2.
      email: values.email_2,
      phone: values.phone,
      student_first_name: values.student_first_name,
      student_last_name: values.student_last_name,
      student_email: values.student_email,
      student_phone_number: values.student_phone_number,
      state_territory_country: values.state_territory_country,
      state: values.state,
      country_dropdown: values.country_dropdown,
      which_year_are_you_interested_in_tutoring_for_: values.which_year_are_you_interested_in_tutoring_for_,
      year_level: values.year_level,
      school_text: values.school_text,
      school_code: values.school_code,
      acara_id: values.acara_id,
      lms_school_id: values.lms_school_id,
      program_interest: joined("program_interest"),
      web_form__interested_subject: joined("web_form__interested_subject"),
      web_form__preferred_campuses: joined("web_form__preferred_campuses"),
      referral: values.referral
    };
  }
  // Anything SECTION_DEFS lists that applyPrefill has no home for — today only
  // the no-program waitlist tick.
  function applyDraftValue(name, value) {
    if (value === undefined || value === null || value === "") return;
    var selector = '[name="' + name + '"]';
    if (Array.isArray(value)) {
      attemptCheckboxValues(selector, value);
      return;
    }
    // The guardian block is shut by default, so a restored answer would go
    // into a box nobody can see — open it first, then fill.
    if (ADD_GUARDIAN_FIELD_NAMES.indexOf(name) !== -1) openAddGuardian(false);
    if (name === "guardian_phone") {
      setPhoneValueWhenPresent(selector, value, 10);
      return;
    }
    setTextWhenPresent(selector, value, 10);
  }
  function restoreDraft(values) {
    applyPrefill(draftValuesToContact(values), null, null);
    draftFieldNames().forEach(function (name) {
      if (DRAFT_PREFILL_FIELDS.indexOf(name) !== -1) return;
      applyDraftValue(name, values[name]);
    });
  }
  /* Restoring values into HubSpot's selects is not enough on its own. The
     embed is a React app: assigning .value and dispatching change updates one
     field's state, but React re-renders the form between assignments, so any
     evaluator that fires during the restore reads the OTHER selects as empty
     — verified on staging, where the three change-driven evaluator runs each
     saw exactly one of location/intake/year level. React then commits the
     real values, but nothing runs the evaluators again, leaving the school
     box and the program cards disabled behind filled-in answers until a
     manual change fired one. So the whole derived layer is re-run on a
     settle timer after any bulk fill, the same retry pattern
     defaultContactTypeToStudent() uses for the same hydration reason. Each
     pass is idempotent, so passes that land early or twice are harmless. */
  /* HubSpot's intl-phone select lists country names alone, so "+61" only
     appears once it has been chosen — inside the number box, where Angad
     rightly read it as part of the number rather than as the country's code
     (25 Aug 2026). The code goes on the country, where it belongs, and the
     select takes the width to carry it.

     Labels only. The dial code inside the number box is HubSpot's widget
     writing it there, and it puts it straight back if it is removed — the
     value it composes for submission is read off that box, so taking the
     prefix out means owning the submitted number, which is not a thing to do
     without asking.

     PHONE_DIAL_CODES maps a code to its primary country, so countries sharing
     one (+1 for Canada, +44 for Jersey) are not in it. Those keep their plain
     name: a missing code reads as ordinary, a wrong one does not. */
  var phoneDialByIso = null;
  function dialCodeForIso(iso) {
    if (!phoneDialByIso) {
      phoneDialByIso = {};
      for (var i = 0; i < PHONE_DIAL_CODES.length; i++) phoneDialByIso[PHONE_DIAL_CODES[i][1].toUpperCase()] = PHONE_DIAL_CODES[i][0];
    }
    return phoneDialByIso[String(iso || "").toUpperCase()] || null;
  }
  var PHONE_LABELLED_ATTR = "data-contour-dial-labelled";
  var PHONE_FULL_LABEL_ATTR = "data-contour-country-label";
  /* A native select's closed box shows the selected option's own text, and
     "Australia (+61)" needs 170px where the box has 131. So the text changes
     with the state: the full name while the list is open, where there is room
     and the name is what you are scanning for, and "AU +61" once chosen, where
     all that is left to say is which country this number belongs to.

     The ISO code rather than the dial code alone, because dial codes are not
     unique — +1 is the United States and Canada both, +44 is the UK and
     Jersey. "AU" answers "which country" in a way "+61" cannot.

     On a phone the ISO goes too: the country box shares one row with the
     number box at a third of maybe 300px, and "AU (+61)" crowds it where
     "+61" sits with room. The ambiguity the ISO guards against is accepted
     there — the open list still shows full names, so the pick itself is
     never blind (Amrit, 29 Aug 2026). */
  var phoneNarrowViewport = window.matchMedia ? window.matchMedia("(max-width: 480px)") : null;
  function shortCountryLabel(opt) {
    var dial = dialCodeForIso(opt.value);
    var iso = String(opt.value || "").toUpperCase();
    if (!dial) return opt.getAttribute(PHONE_FULL_LABEL_ATTR) || opt.textContent;
    if (phoneNarrowViewport && phoneNarrowViewport.matches) return "+" + dial;
    return iso + " (+" + dial + ")";
  }
  function setCountryLabelsExpanded(select, expanded) {
    Array.prototype.forEach.call(select.options, function (opt) {
      var full = opt.getAttribute(PHONE_FULL_LABEL_ATTR);
      if (!full) return;
      var wanted = expanded || !opt.selected ? full : shortCountryLabel(opt);
      if (opt.textContent !== wanted) opt.textContent = wanted;
    });
  }
  function labelPhoneCountryOptions() {
    if (!formRoot) return;
    Array.prototype.forEach.call(formRoot.querySelectorAll(".hs-fieldtype-intl-phone select, .contour-intl-phone select"), function (select) {
      // Re-applied after a HubSpot re-render rebuilds the options, but not on
      // every pass over the same ones — 200 labels is not free.
      if (select.getAttribute(PHONE_LABELLED_ATTR) !== "1") {
        select.setAttribute(PHONE_LABELLED_ATTR, "1");
        Array.prototype.forEach.call(select.options, function (opt) {
          if (!opt.value) return;
          var dial = dialCodeForIso(opt.value);
          if (!dial) return;
          var name = (opt.textContent || "").replace(/\s*\(\+\d+\)\s*$/, "");
          opt.setAttribute(PHONE_FULL_LABEL_ATTR, name + " (+" + dial + ")");
        });
        // Full names back while the list is being read, short again once it
        // closes. focus covers the keyboard, pointerdown the mouse — the list
        // renders after both, so it is never caught mid-swap.
        select.addEventListener("focus", function () {
          setCountryLabelsExpanded(select, true);
        });
        select.addEventListener("pointerdown", function () {
          setCountryLabelsExpanded(select, true);
        });
        select.addEventListener("blur", function () {
          setCountryLabelsExpanded(select, false);
        });
        select.addEventListener("change", function () {
          setCountryLabelsExpanded(select, false);
        });
      }
      if (document.activeElement !== select) setCountryLabelsExpanded(select, false);
    });
  }
  // A rotation across the 480px line changes what the short label should
  // say, and nothing else would revisit an already-labelled select.
  if (phoneNarrowViewport && phoneNarrowViewport.addEventListener) {
    phoneNarrowViewport.addEventListener("change", function () {
      labelPhoneCountryOptions();
    });
  }
  /* The dial code sat inside the number box because HubSpot's widget puts it
     there, and it puts it straight back when removed — the value it composes
     for submission is read off that box. So the box is not fought: it is taken
     off the screen, and one of ours stands in front of it.

     One direction only. Ours holds the national number and writes
     "+<dial> <national>" through to HubSpot's, which then normalises it
     however it likes — invisibly, and without anything of ours having to be
     right about the format. There is nothing to race, because nothing is
     being contested (Amrit, 25 Aug 2026).

     HubSpot's box stays in the document rather than being removed: it is what
     the widget composes from, what carries the field name on the student's
     control, and what every check in this file already reads. It is only
     hidden, and kept out of the tab order so nobody lands in a box they
     cannot see. */
  var PHONE_PROXY_CLASS = "contour-phone-proxy";
  var PHONE_PROXY_ATTR = "data-contour-phone-proxied";
  /* DUPLICATE COUNTRY CODE — "91 9876543210" typed into a box that already
     has +91 on its dropdown. Without the plus nothing marks it international,
     so it composed to "+91 919876543210" and passed the 7–20 digit rule.

     A number that merely starts with the same digits as its country code is
     told apart by length: an Indian mobile is 10 national digits, so
     "9198765432" fits and is left alone, while "919876543210" is two over and
     the two extra are the code. The code is only ever taken off when the
     number is too long for its country AND dropping the code brings it into
     range — never off a number that already fits. For countries not in the
     table the E.164 cap of 15 digits (code + national) decides.

     Bounds are national-digit counts after the trunk zero, for countries with
     a fixed or tightly bounded plan. Countries with genuinely variable plans
     (DE, IT, AT, SE, FI, …) are left to the E.164 fallback on purpose.
     (Amrit, 5 Sep 2026) */
  var PHONE_NATIONAL_LENGTHS = {
    "1": [10, 10],    // US / CA
    "7": [10, 10],    // RU / KZ
    "20": [10, 10],   // EG
    "27": [9, 9],     // ZA
    "31": [9, 9],     // NL
    "33": [9, 9],     // FR
    "34": [9, 9],     // ES
    "44": [9, 10],    // UK (a few 01xxx areas run to 9)
    "52": [10, 10],   // MX
    "55": [10, 11],   // BR
    "60": [8, 10],    // MY (landlines 8–9, mobiles 9–10)
    "61": [9, 9],     // AU
    "62": [9, 12],    // ID
    "63": [10, 10],   // PH
    "64": [8, 10],    // NZ
    "65": [8, 8],     // SG
    "66": [9, 9],     // TH
    "81": [9, 10],    // JP (landlines 9, mobiles 10)
    "82": [9, 10],    // KR
    "84": [9, 9],     // VN
    "86": [11, 11],   // CN
    "90": [10, 10],   // TR
    "91": [10, 10],   // IN
    "92": [10, 10],   // PK
    "94": [9, 9],     // LK
    "98": [10, 10],   // IR
    "234": [10, 10],  // NG
    "254": [9, 9],    // KE
    "353": [9, 9],    // IE
    "852": [8, 8],    // HK
    "880": [10, 10],  // BD
    "966": [9, 9],    // SA
    "971": [8, 9],    // AE (landlines 8, mobiles 9)
    "977": [10, 10]   // NP
  };
  var PHONE_E164_MAX_DIGITS = 15;
  var PHONE_FALLBACK_MIN_DIGITS = 7;
  var PHONE_FALLBACK_MAX_DIGITS = 20;
  /* Countries whose length is enforced as a validation rule, not only used to
     tell a duplicated code from a genuine number. Agreed with Akshay on Slack
     (7 Sep 2026): the main demographic — AU, NZ, UK — plus Canada, US,
     Malaysia, Japan and Dubai; India added the same day (10 digits for both
     mobiles and landlines with their STD code). Everywhere else keeps the generic 7–20 rule so
     nobody is turned away on a numbering plan nobody here has checked. No
     library: the table above is the whole of it. */
  var PHONE_LENGTH_ENFORCED_DIALS = ["61", "64", "44", "1", "60", "81", "971", "91"];
  function phoneLengthRule(dial) {
    if (!dial || PHONE_LENGTH_ENFORCED_DIALS.indexOf(dial) === -1) return null;
    return PHONE_NATIONAL_LENGTHS[dial] || null;
  }
  // national: digits after the country code with the trunk zero already off.
  function phoneNationalLengthOk(dial, national) {
    var rule = phoneLengthRule(dial);
    var min = rule ? rule[0] : PHONE_FALLBACK_MIN_DIGITS;
    var max = rule ? rule[1] : PHONE_FALLBACK_MAX_DIGITS;
    return national.length >= min && national.length <= max;
  }
  // One wording for every country. A first cut spelled out the expected digit
  // count ("9 digits after the country code"); it wrapped to a second line on
  // the phone and read as instruction rather than error, so it went (Amrit,
  // 7 Sep 2026). The dial code is still taken so the call sites need not
  // change if a per-country hint ever comes back.
  function phoneLengthMessage(dial) {
    return "Please enter a valid phone number.";
  }
  // The dial code of whichever widget the box belongs to — HubSpot's
  // .hs-fieldtype-intl-phone for the guardian, the page's .contour-intl-phone
  // for the student. Both dropdowns carry an ISO or dial value dialCodeForIso
  // understands.
  function phoneGroupDial(input) {
    var group = input && input.closest ? input.closest(".hs-fieldtype-intl-phone, .contour-intl-phone") : null;
    var select = group ? group.querySelector("select") : null;
    return select ? dialCodeForIso(select.value) : null;
  }
  // The national digits with the duplicated code taken off, or null when
  // there is nothing to take off — no code at the front, or the number is a
  // plausible length as it stands, or stripping would not make it one.
  function stripDuplicateDial(dial, national) {
    if (!dial || !national || national.indexOf(dial) !== 0) return null;
    // "61 0412…": the trunk zero can sit behind the duplicated code too.
    var stripped = national.slice(dial.length).replace(/^0+/, "");
    if (stripped === "") return null;
    var range = PHONE_NATIONAL_LENGTHS[dial];
    if (range) {
      if (national.length <= range[1]) return null;
      if (stripped.length < range[0] || stripped.length > range[1]) return null;
      return stripped;
    }
    if (dial.length + national.length <= PHONE_E164_MAX_DIGITS) return null;
    if (dial.length + stripped.length > PHONE_E164_MAX_DIGITS) return null;
    if (stripped.length < PHONE_FALLBACK_MIN_DIGITS) return null;
    return stripped;
  }
  // "0091 …" and, with a North American country selected, "011 91 …": the
  // international exit codes people type from habit. Rewritten to "+…" so the
  // pasted-number branch moves the country onto the dropdown. "011" is only
  // read that way for +1 — it is the start of real numbers elsewhere (0117 is
  // Bristol). Returns the rewritten value, or null when nothing applies.
  function phoneExitCodeToPlus(value, dial) {
    var compact = value.replace(/[\s().-]/g, "");
    if (/^00\d/.test(compact)) return "+" + compact.slice(2);
    if (dial === "1" && /^011\d/.test(compact)) return "+" + compact.slice(3);
    return null;
  }
  // Told, not just fixed: the note sits where HubSpot's field description
  // would, in the email typo hint's voice, and goes on the next keystroke.
  var PHONE_NOTE_CLASS = "contour-phone-note";
  var PHONE_NOTE_MESSAGE = "Looks like the country code was entered twice, so we removed it.";
  function phoneNoteNode(group) {
    var wrap = fieldWrapper(group) || group.parentElement;
    return wrap ? wrap.querySelector("." + PHONE_NOTE_CLASS) : null;
  }
  function showPhoneNote(group) {
    var node = phoneNoteNode(group);
    if (node) return;
    var wrap = fieldWrapper(group) || group.parentElement;
    if (!wrap) return;
    node = document.createElement("div");
    node.className = "hs-field-desc " + PHONE_NOTE_CLASS;
    node.setAttribute("role", "status");
    node.textContent = PHONE_NOTE_MESSAGE;
    wrap.appendChild(node);
  }
  function clearPhoneNote(group) {
    var node = phoneNoteNode(group);
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }
  function phoneGroupParts(group) {
    return {
      real: group.querySelector('input[type="tel"]:not(.' + PHONE_PROXY_CLASS + ')'),
      proxy: group.querySelector("." + PHONE_PROXY_CLASS),
      select: group.querySelector("select")
    };
  }
  // settle: true on blur and at submit, when the box is finished and may be
  // corrected (duplicate code, exit code); false on every keystroke.
  function pushProxyThrough(group, settle) {
    var parts = phoneGroupParts(group);
    if (!parts.real || !parts.proxy) return;
    // A pasted full international number wins over the current select: its
    // country moves onto the dropdown and only the national digits stay in
    // the box, rather than composing a second dial code in front of it.
    var pasted = (parts.proxy.value || "").trim();
    if (settle && pasted.charAt(0) !== "+" && parts.select) {
      var rewritten = phoneExitCodeToPlus(pasted, dialCodeForIso(parts.select.value));
      if (rewritten && splitE164(rewritten)) pasted = rewritten;
    }
    if (pasted.charAt(0) === "+" && parts.select) {
      var pastedParts = splitE164(pasted);
      if (pastedParts && selectPhoneCountryOption(parts.select, pastedParts)) {
        parts.proxy.value = pastedParts.national;
        fireInputEvents(parts.select);
      }
    }
    // Typing "+91 98…" one key at a time hands the country over at "+91" and
    // leaves the space behind in the box; tidied once the visitor is done.
    if (settle && parts.proxy.value !== (parts.proxy.value || "").trim()) parts.proxy.value = parts.proxy.value.trim();
    var dial = parts.select ? dialCodeForIso(parts.select.value) : null;
    // Read as a national number even if something put a dial code in our box:
    // whatever seeds it, only one code goes into the composed value.
    var typed = phoneNationalDigits((parts.proxy.value || "").trim());
    // Leading zeros are trunk prefixes (0412… in AU, 07… in the UK) and are
    // never part of the international number the real box carries.
    if (dial) typed = typed.replace(/^0+/, "");
    // Only once the visitor has left the box (or at submit): rewriting the
    // box mid-word would move the caret out from under them, and a number is
    // only "too long" once it is finished.
    if (settle) {
      var stripped = stripDuplicateDial(dial, typed);
      if (stripped !== null) {
        typed = stripped;
        parts.proxy.value = stripped;
        showPhoneNote(group);
      }
    }
    // Empty stays empty: a box holding nothing but a dial code is what made
    // "+91" read as an answered phone number in the first place.
    var next = typed === "" ? "" : (dial ? "+" + dial + " " : "") + typed;
    if (parts.real.value === next) return;
    parts.real.value = next;
    parts.real.dispatchEvent(new Event("input", { bubbles: true }));
    parts.real.dispatchEvent(new Event("change", { bubbles: true }));
  }
  // The other way — but only once, when the proxy is first built, to seed it
  // from whatever was already there: HubSpot's geo seed, a value HubSpot kept
  // across its own re-render, a draft restored before the proxy existed.
  // Never on later passes: HubSpot recomposes its own box on country switches
  // and re-renders, sometimes with the dial code doubled ("+880 880…"), and
  // pulling that back into view is what kept painting the country code into
  // the visible field on every subject click (Amrit, 1 Sep 2026).
  function pullProxyFromReal(group) {
    var parts = phoneGroupParts(group);
    if (!parts.real || !parts.proxy) return;
    if (document.activeElement === parts.proxy) return;
    var national = phoneNationalDigits(parts.real.value || "");
    if ((parts.proxy.value || "").replace(/\D/g, "") === national) return;
    parts.proxy.value = national;
  }
  var PHONE_SELECT_BOUND_ATTR = "data-contour-phone-select-bound";
  function enhancePhoneBoxes() {
    if (!formRoot) return;
    // Found by shape rather than by container class: a select next to a tel
    // box is a phone widget whoever built it. The guardian's is HubSpot's
    // .hs-fieldtype-intl-phone and the student's is a .contour-intl-phone
    // assembled elsewhere on the page, and keying off those names left the
    // student's untouched on the Guardian flow — the dial code still sitting
    // in the box, and the restored draft putting it back (Amrit, 25 Aug 2026).
    Array.prototype.forEach.call(formRoot.querySelectorAll('input[type="tel"]'), function (real) {
      if (real.classList.contains(PHONE_PROXY_CLASS)) return;
      var group = real.parentElement;
      var select = group && group.querySelector("select");
      if (!group || !select) return;
      var proxy = group.querySelector("." + PHONE_PROXY_CLASS);
      // Tagging the widget's box and building ours are separate jobs: HubSpot
      // rebuilds that box whenever the country changes, so it arrives untagged
      // again and has to be re-hidden — while the proxy beside it is still the
      // same element the visitor is typing in, and must not be replaced under
      // them (Amrit, 25 Aug 2026).
      // Unconditional, not guarded by the attribute: the widget rewrites this
      // box's class list on a country change while leaving our attribute on
      // it, so a guard here let it come back into view with the flag still
      // saying it had been dealt with. All three writes are idempotent.
      real.setAttribute(PHONE_PROXY_ATTR, "1");
      if (!real.classList.contains("contour-phone-real")) real.classList.add("contour-phone-real");
      if (real.getAttribute("tabindex") !== "-1") real.setAttribute("tabindex", "-1");
      if (real.getAttribute("aria-hidden") !== "true") real.setAttribute("aria-hidden", "true");
      var created = false;
      if (!proxy) {
        created = true;
        proxy = document.createElement("input");
        proxy.type = "tel";
        /* Deliberately NOT carrying contour-intl-phone__number. That class is
           the page's own, and the page's script is what seeds a dial code
           into the box wearing it — so borrowing it for the styling had the
           page seeding ours as well, and the write-through then put a second
           dial code in front of that. "+91 +91 123456789" fails HubSpot's own
           character check, which is the error that showed under the student's
           phone on the Guardian flow (Amrit, 25 Aug 2026). */
        proxy.className = "hs-input " + PHONE_PROXY_CLASS;
        proxy.setAttribute("inputmode", "tel");
        proxy.setAttribute("autocomplete", "tel-national");
        if (real.placeholder) proxy.placeholder = real.placeholder;
        var wrap = fieldWrapper(real);
        var label = wrap && wrap.querySelector("label");
        if (label && label.id) proxy.setAttribute("aria-labelledby", label.id);
        else if (label) proxy.setAttribute("aria-label", (label.textContent || "Phone Number").replace(/\*/g, "").trim());
        proxy.addEventListener("input", function () {
          clearPhoneNote(group);
          pushProxyThrough(group);
        });
        proxy.addEventListener("change", function () {
          pushProxyThrough(group);
        });
        // Bound at creation, so it runs before the blur listeners the
        // validators add later: the box is settled before anything judges it.
        proxy.addEventListener("blur", function () {
          pushProxyThrough(group, true);
        });
      }
      // Kept immediately after the widget's box wherever that box has moved to.
      if (proxy.previousElementSibling !== real) real.parentNode.insertBefore(proxy, real.nextSibling);
      if (select.getAttribute(PHONE_SELECT_BOUND_ATTR) !== "1") {
        select.setAttribute(PHONE_SELECT_BOUND_ATTR, "1");
        // The dial code moved, so the composed value has to move with it —
        // after the widget has finished reseeding the box it is about to
        // rebuild.
        select.addEventListener("change", function () {
          setTimeout(function () {
            enhancePhoneBoxes();
            pushProxyThrough(group);
          }, 0);
        });
      }
      if (created) {
        pullProxyFromReal(group);
      } else if ((proxy.value || "").trim() !== "") {
        // One-way from here on: the proxy is the only box the visitor types
        // in, so every later pass re-asserts its compose over the real box —
        // undoing whatever HubSpot's re-render seeded there — instead of
        // pulling the widget's own recompositions back into view. An empty
        // proxy leaves the real box alone mid-session (the geo seed stays
        // readable); the submit sweep settles that case at the door.
        pushProxyThrough(group);
      }
    });
  }
  // SUBMIT-TIME SWEEP — the last word on what the phone fields carry out the
  // door. Mid-session HubSpot's widget may re-seed or recompose its own box
  // behind the proxy; nothing the visitor can see, and nothing worth fighting
  // over turn by turn. What must never happen is that state leaving with the
  // submission: recompose every group from its proxy, trim, and write the
  // result onto the real box and HubSpot's hidden mirror alike. An empty
  // proxy leaves an empty field — never a bare "+61 " — so a dial-only value
  // cannot land in the CRM and HubSpot's own required check keeps its voice.
  function normalizePhoneValuesForSubmit() {
    if (!formRoot) return;
    Array.prototype.forEach.call(formRoot.querySelectorAll("." + PHONE_PROXY_CLASS), function (proxy) {
      var group = proxy.parentElement;
      var parts = group ? phoneGroupParts(group) : null;
      if (!parts || !parts.real || !parts.proxy) return;
      pushProxyThrough(group, true);
      var composed = (parts.real.value || "").trim();
      if (parts.real.value !== composed) {
        parts.real.value = composed;
        fireInputEvents(parts.real);
      }
      var mirror = group.querySelector('input[type="hidden"]');
      if (mirror && mirror.value !== composed) {
        mirror.value = composed;
        fireInputEvents(mirror);
      }
    });
  }
  function refreshDerivedFieldState() {
    labelPhoneCountryOptions();
    enhancePhoneBoxes();
    evaluateProgramInterestOptions();
    evaluateInterestedSubjectsOptions();
    evaluateCampusOptions();
    evaluateYearLevelOptions();
    evaluateSchoolFieldVisibility();
    evaluateIntakeYearDependents();
    applyPendingPrefill();
    renderWelcomeConsultation();
    renderSubjectSummary();
    renderUcatIntakeNote();
    syncReferralCodeField();
  }
  function scheduleDerivedStateRefresh(tries) {
    if (tries === undefined) tries = 6;
    if (tries <= 0) return;
    setTimeout(function () {
      refreshDerivedFieldState();
      scheduleDerivedStateRefresh(tries - 1);
    }, 250);
  }
  function initDraftRestore() {
    if (!draftCacheEnabled()) return false;
    var entry = readDraft();
    var values = entry && entry.values;
    if (!values || !draftHasAnswers(values)) return false;
    // The prefill context comes back before the values do, so the evaluators
    // the restore fires already see the trialled subjects as taken and the
    // observer re-locks the email boxes as HubSpot re-renders them.
    if (entry.prefill) {
      // Any prefill meta at all means this draft was started on a pre-fill
      // link, so the question stays answered and hidden through the restore.
      beginPrefillLinkSession();
      prefetchedTrialSubjectCodes = entry.prefill.trial || [];
      prefetchedEnrolledSubjectCodes = entry.prefill.enrolled || [];
      if (typeof entry.prefill.guardians === "number") addGuardianRecordCount = entry.prefill.guardians;
      if (entry.prefill.guardianFromRecord) {
        addGuardianPrefilled = true;
        addGuardianPrefilledEmail = String(entry.prefill.guardianEmail || "").trim().toLowerCase();
      }
      (entry.prefill.locks || []).forEach(function (lock) {
        // Drafts written before the locks carried values stored bare
        // selectors; the address then comes from the draft values by name.
        var selector = typeof lock === "string" ? lock : lock.s;
        var value = typeof lock === "string" ? "" : lock.v;
        if (!value) {
          var nameMatch = /\[name="([^"]+)"\]/.exec(selector || "");
          if (nameMatch) value = values[nameMatch[1]];
          if (Array.isArray(value)) value = value[0];
        }
        recordPrefilledFieldLock(selector, value);
      });
      if (prefetchedTrialSubjectCodes.length > 0 || prefetchedEnrolledSubjectCodes.length > 0) {
        setFieldLabelText("interestedSubjects", "Additional Subjects");
      }
    }
    // Ahead of restoreDraft: the values it puts back trigger the first
    // section pass, and that pass has to see the hand-set states or it
    // collapses the cards on its own before they can be applied. Same for
    // the program cards: the matrix values coming back run the default-tick
    // pass, which must already know the visitor had taken the cards over.
    restoreSectionBoxState(entry.boxes);
    if (entry.programsTouched) programCardsTouched = true;
    restoreDraft(values);
    enforcePrefilledFieldLock();
    if (!campaignTag) renderDraftBanner(firstNameFromDraft(values));
    scheduleDerivedStateRefresh();
    return true;
  }
  // The visitor has just changed an answer themselves. Reached from the
  // form-level listeners above once they have ruled the event a real one, and
  // directly from the intake-year gate, whose tiles are buttons of this
  // file's own: the select they write to only ever sees a programmatic
  // change, so the listeners would (rightly) ignore it.
  function noteVisitorDraftEdit() {
    if (!draftCacheEnabled()) return;
    draftUserTouched = true;
    if (prefillSessionLive) {
      // The form has just diverged from the record, so the URL must stop
      // claiming to be it. The draft that starts saving now carries the
      // prefill context (email locks, trialling codes) — see
      // draftPrefillMeta — so the refresh this enables loses nothing.
      prefillSessionLive = false;
      stripStudentIdFromUrl();
    }
    // Recognised or not, the visit is the visitor's from their first edit: a
    // refresh restores their answers, never a record HubSpot has tied the
    // browser to since.
    if (recognitionRequested) setTabFlag(RECOGNITION_DONE_KEY);
    scheduleDraftSave();
  }
  function initDraftCache() {
    if (!draftCacheEnabled()) return;
    // Only the student's own input starts a draft. Every prefill in this file
    // dispatches its own events, and those arrive with isTrusted false, so
    // this one test keeps restored and prefetched answers from being written
    // straight back as if they had been typed.
    function onUserEdit(e) {
      // Two tests, because neither is sufficient on its own: isTrusted rules
      // out this file's hand-dispatched events, and the counter rules out the
      // browser's own input/change events raised by our setCheckboxChecked
      // calling click().
      if (!e.isTrusted || isProgrammaticEdit()) return;
      noteVisitorDraftEdit();
    }
    formRoot.addEventListener("input", onUserEdit);
    formRoot.addEventListener("change", onUserEdit);
    // A backgrounded or closed tab would otherwise lose whatever is still
    // sitting in the debounce. pagehide is the one that fires reliably on iOS.
    window.addEventListener("pagehide", flushDraftSave);
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") flushDraftSave();
    });
  }
  // Welcome Consultations are booked through HubSpot's own scheduler, framed from the Contour page
  // on the link domain. That page skins it and posts its height and the finished booking back here.
  // Only UCAT outside the UK books here: the UK team is not on HubSpot yet, so UK families keep the
  // open-soon note and are never shown the calendar, and Selective & Scholarship keeps its note too.
  var WC_EMBED_ORIGIN = "https://www.link.contoureducation.com.au";
  var WC_EMBED_PAGE = WC_EMBED_ORIGIN + "/book/medprep-welcome-consultation-anz";
  // TestPrep (Selective & Scholarship) families book on their own round robin page from midnight on Sunday 1 November 2026
  // in Melbourne; until then they keep the open-soon note.
  var WC_TESTPREP_AUDIENCE = "Selective & Scholarship";
  var WC_TESTPREP_PAGE = WC_EMBED_ORIGIN + "/book/testprep-welcome-consultation";
  var WC_TESTPREP_OPENS = Date.parse("2026-10-31T13:00:00Z");
  var WC_EMBED_AUDIENCES = ["UCAT", WC_TESTPREP_AUDIENCE];
  // Only Year 7 and Year 8 Selective Entry students book a Welcome Consultation. Year 5 Scholarship and Year 6 Selective Entry
  // open later, so those families keep the open-soon note, as UK families do.
  var WC_TESTPREP_YEARS = ["Year 7", "Year 8"];
  function isTestprepConsultYear() {
    var checkedSubjects = qAll(FIELD_SELECTORS.interestedSubjects + ":checked");
    for (var i = 0; i < checkedSubjects.length; i++) {
      if (isHeldSubjectOption(checkedSubjects[i])) continue;
      var classification = getClassification(checkedSubjects[i]);
      if (classification.program !== "TestPrep" || !classification.yearsShown) continue;
      for (var j = 0; j < classification.yearsShown.length; j++) {
        if (WC_TESTPREP_YEARS.indexOf(classification.yearsShown[j]) !== -1) return true;
      }
    }
    return false;
  }
  var WC_BOOKED_MESSAGE = "contour-wc-booked";
  var WC_BOOKING_STORAGE_KEY = "contour_form1_wc_bookings";
  var WC_BOOKINGS_KEPT = 5;
  var WC_WAITING_NOTE = "Fill in your details above to book your Welcome Consultation.";
  var WC_BOOKED_TITLE = "Your Welcome Consultation is booked";
  var WC_BOOKED_SENT = "The invitation has been emailed to you.";
  var WC_LOCKED_NOTE = "Your Welcome Consultation is booked under these details, so they can no longer be changed.";
  // The answers a booking is filed under, as [FIELD_SELECTORS key, identity key].
  var WC_LOCKED_FIELDS = [["firstName", "firstname"], ["lastName", "lastname"], ["emailTemp", "email"], ["studentFirstName", "wc_student_first_name"], ["studentLastName", "wc_student_last_name"], ["studentEmail", "wc_student_email"]];
  var wcEmbed = { key: "", values: null, booked: false, restored: false, start: 0, watching: false, listening: false };
  // Held subjects are skipped in both: a student already trialling UCAT has
  // had their Welcome Consultation, so their hidden tick must not resurrect
  // the Calendly block or the TestPrep booking restriction on a prefill visit.
  function isTestprepSelected() {
    var checkedSubjects = qAll(FIELD_SELECTORS.interestedSubjects + ":checked");
    for (var i = 0; i < checkedSubjects.length; i++) {
      if (isHeldSubjectOption(checkedSubjects[i])) continue;
      if (getClassification(checkedSubjects[i]).program === "TestPrep") return true;
    }
    return false;
  }
  function isUcatSelected() {
    var checkedSubjects = qAll(FIELD_SELECTORS.interestedSubjects + ":checked");
    for (var i = 0; i < checkedSubjects.length; i++) {
      if (isHeldSubjectOption(checkedSubjects[i])) continue;
      if (isUcatSubject(getClassification(checkedSubjects[i]))) return true;
      var labelText = optionLabelText(checkedSubjects[i]);
      if (UCAT_UK_PATTERN.test(labelText) || UCAT_ANZ_PATTERN.test(labelText)) return true;
    }
    return false;
  }
  // The booking has to carry exactly the identity the signup will submit. LGM-04/05 files the
  // signup under the booking's contact only when the email and both names match; the same email
  // under another name goes to manual review as a separate record.
  // The booking form also asks the student's year level in 2027, state and school (31 Oct 2026, Amitav and Josh: they arrived empty).
  // The signup already has them, so they are prefilled like the phone: left out of wcIdentityKey, so they stay the visitor's to change
  // and editing them never restarts a booking part way through. Only values the booking form's dropdowns accept are sent (its HubSpot
  // properties wc_student_year_level and wc_student_state, read 31 Oct 2026); anything else is left for the family to pick.
  var WC_YEAR_LEVELS = ["Year 5", "Year 6", "Year 7", "Year 8", "Year 9", "Year 10", "Year 11", "Year 12", "Year 13", "Graduated"];
  var WC_STATES = ["VIC", "NSW", "QLD", "SA", "WA", "TAS", "ACT", "NT", "New Zealand", "United Kingdom"];
  function wcYearLevel(value) {
    if (WC_YEAR_LEVELS.indexOf(value) !== -1) return value;
    if (/^Year 13\b/.test(value)) return "Year 13";
    if (/^(Graduated|Gap Year|University|Higher education|PhD)/i.test(value)) return "Graduated";
    return "";
  }
  function wcState(value) {
    if (WC_STATES.indexOf(value) !== -1) return value;
    if (value === "NZ") return "New Zealand";
    return value ? "Other" : "";
  }
  function wcIdentity() {
    var guardian = isGuardianContactType();
    var values = {
      firstname: getValue(FIELD_SELECTORS.firstName).trim(),
      lastname: getValue(FIELD_SELECTORS.lastName).trim(),
      email: getValue(FIELD_SELECTORS.emailTemp).trim(),
      phone: getValue(FIELD_SELECTORS.guardianPhone).trim(),
      wc_booked_by: guardian ? "parent" : "student"
    };
    if (guardian) {
      values.wc_student_first_name = getValue(FIELD_SELECTORS.studentFirstName).trim();
      values.wc_student_last_name = getValue(FIELD_SELECTORS.studentLastName).trim();
      values.wc_student_email = getValue(FIELD_SELECTORS.studentEmail).trim();
    }
    var yearLevel = wcYearLevel(getValue(FIELD_SELECTORS.yearLevel).trim());
    if (yearLevel) values.wc_student_year_level = yearLevel;
    var state = wcState(getValue(FIELD_SELECTORS.location).trim());
    if (state) values.wc_student_state = state;
    var school = getValue(FIELD_SELECTORS.schoolText).trim();
    if (school && school !== SCHOOL_NOT_ASKED_VALUE) values.wc_student_school = school;
    return values;
  }
  // The UK check reads the location on every render, so a family that switches to the UK after the
  // calendar has loaded loses it straight away.
  function wcBookableAudiences(audiences) {
    if (!WC_BOOKINGS_OPEN || getValue(FIELD_SELECTORS.location) === UK_TOKEN) return [];
    return audiences.filter(function (audience) {
      if (audience === WC_TESTPREP_AUDIENCE && (Date.now() < WC_TESTPREP_OPENS || !isTestprepConsultYear())) return false;
      return WC_EMBED_AUDIENCES.indexOf(audience) !== -1;
    });
  }
  function wcIdentityReady(values) {
    var email = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
    if (!values.firstname || !values.lastname || !email.test(values.email)) return false;
    if (values.wc_booked_by === "parent") {
      return !!values.wc_student_first_name && !!values.wc_student_last_name && email.test(values.wc_student_email);
    }
    return true;
  }
  // Everything the booking is filed under. The phone is left out: it is prefilled but stays the
  // visitor's to change, and changing it must not restart a booking they are part way through.
  function wcIdentityKey(values) {
    return [values.wc_booked_by, values.firstname, values.lastname, values.email, values.wc_student_first_name || "", values.wc_student_last_name || "", values.wc_student_email || ""].join("|").toLowerCase();
  }
  // A booking is remembered by a fingerprint of those details rather than the names and addresses
  // themselves: enough to recognise the same details coming back, nothing to read off the device.
  function wcFingerprint(text) {
    var hash = 0x811c9dc5;
    for (var i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = (hash + (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24)) >>> 0;
    }
    return hash.toString(16);
  }
  // Kept beside the draft and under its rules: never for internal sessions, gone after the draft's
  // TTL. It outlives the submit on purpose. A refresh, a closed tab or a second visit brings the
  // same details back, and that family already has its consultation; offering the scheduler again
  // is how a second booking gets made.
  function readWcBookings() {
    if (!draftCacheEnabled()) return [];
    var parsed = null;
    try {
      parsed = JSON.parse(draftStorage().getItem(WC_BOOKING_STORAGE_KEY) || "[]");
    } catch (err) {
      parsed = null;
    }
    if (!Array.isArray(parsed)) return [];
    var now = Date.now();
    return parsed.filter(function (entry) {
      return entry && typeof entry.key === "string" && typeof entry.savedAt === "number" && now - entry.savedAt <= DRAFT_TTL_MS;
    });
  }
  function rememberWcBooking(values, start) {
    if (!draftCacheEnabled()) return;
    var key = wcFingerprint(wcIdentityKey(values));
    var kept = readWcBookings().filter(function (entry) {
      return entry.key !== key;
    });
    kept.unshift({ key: key, start: start, savedAt: Date.now() });
    try {
      draftStorage().setItem(WC_BOOKING_STORAGE_KEY, JSON.stringify(kept.slice(0, WC_BOOKINGS_KEPT)));
    } catch (err) { }
  }
  function findWcBooking(values) {
    var key = wcFingerprint(wcIdentityKey(values));
    return readWcBookings().filter(function (entry) {
      return entry.key === key;
    })[0] || null;
  }
  function wcBookedWhen(start) {
    if (!start) return "";
    try {
      return new Date(start).toLocaleString("en-AU", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
    } catch (err) {
      return "";
    }
  }
  function wcEmbedUrl(base, audiences, values) {
    var params = ["context=signup", "audience=" + encodeURIComponent(audiences.join("|"))];
    Object.keys(values).forEach(function (key) {
      if (values[key]) params.push(key + "=" + encodeURIComponent(values[key]));
    });
    return base + "?" + params.join("&");
  }
  // Delegated from the form root, so the listener outlives HubSpot's re-renders of the inputs.
  function watchWcIdentity() {
    if (wcEmbed.watching) return;
    wcEmbed.watching = true;
    var selectors = [FIELD_SELECTORS.contactType];
    WC_LOCKED_FIELDS.forEach(function (pair) {
      selectors.push(FIELD_SELECTORS[pair[0]]);
    });
    var watched = selectors.join(", ");
    formRoot.addEventListener("change", function (e) {
      if (e.target && e.target.matches && e.target.matches(watched)) renderWelcomeConsultation();
    });
  }
  // Re-applied on every render while booked: a HubSpot re-render can hand back a fresh, empty,
  // unlocked box, and the booked answer goes back into it before it is locked again.
  function lockWcIdentity(wrapper) {
    var values = wcEmbed.values || {};
    WC_LOCKED_FIELDS.forEach(function (pair) {
      var selector = FIELD_SELECTORS[pair[0]];
      var booked = values[pair[1]] || "";
      if (!q(selector)) return;
      if (booked && (q(selector).value || "").trim() === "") setSelectOrTextValue(selector, booked);
      var input = q(selector);
      if ((input.value || "").trim() === "" || input.readOnly) return;
      input.readOnly = true;
      input.setAttribute("aria-readonly", "true");
      input.classList.add("contour-prefill-locked");
    });
    qAll(FIELD_SELECTORS.contactType).forEach(function (radio) {
      radio.setAttribute("tabindex", "-1");
      radio.setAttribute("aria-disabled", "true");
      var wrap = fieldWrapper(radio);
      if (wrap) wrap.classList.add("contour-wc-locked");
    });
    var note = wrapper.querySelector(".contour-welcome-consultation__locked-note");
    if (note) note.style.display = "";
  }
  function listenForWcEmbed() {
    if (wcEmbed.listening) return;
    wcEmbed.listening = true;
    window.addEventListener("message", function (event) {
      if (event.origin !== WC_EMBED_ORIGIN) return;
      var frame = formRoot && formRoot.querySelector(".contour-welcome-consultation__frame");
      if (!frame || event.source !== frame.contentWindow) return;
      var data = event.data;
      if (!data || typeof data !== "object") return;
      if (typeof data.height === "number" && data.height > 0) frame.style.height = Math.ceil(data.height) + "px";
      if (data.type !== WC_BOOKED_MESSAGE || wcEmbed.booked) return;
      wcEmbed.booked = true;
      wcEmbed.start = Number(data.start) || 0;
      rememberWcBooking(wcEmbed.values, wcEmbed.start);
      renderWelcomeConsultation();
    });
  }
  // Reloads only when the page or the identity changes. Phone edits and the form's frequent
  // re-renders leave the scheduler, and whatever the visitor has picked in it, where it is.
  function mountWcEmbed(container, base, audiences, values) {
    var key = base + "#" + wcIdentityKey(values);
    var frame = container.querySelector(".contour-welcome-consultation__frame");
    if (frame && wcEmbed.key === key) return;
    wcEmbed.key = key;
    wcEmbed.values = values;
    if (!frame) {
      container.innerHTML = "";
      frame = document.createElement("iframe");
      frame.className = "contour-welcome-consultation__frame";
      frame.title = "Book your Welcome Consultation";
      container.appendChild(frame);
    }
    frame.src = wcEmbedUrl(base, audiences, values);
  }
  // Booked in this visit, HubSpot's own confirmation stays on screen in the frame. Booked on an
  // earlier load, the frame would only offer the calendar again, so the form says it instead.
  function renderWcBooked(wrapper) {
    var widget = wrapper.querySelector(".contour-welcome-consultation__widget");
    var waiting = wrapper.querySelector(".contour-welcome-consultation__waiting");
    var banner = wrapper.querySelector(".contour-welcome-consultation__booked");
    if (waiting) waiting.style.display = "none";
    if (wcEmbed.restored) {
      widget.innerHTML = "";
      widget.style.display = "none";
      var when = wcBookedWhen(wcEmbed.start);
      banner.querySelector(".contour-prefill-banner__text").textContent = (when ? when + ". " : "") + WC_BOOKED_SENT;
      banner.style.display = "";
    } else {
      widget.style.display = "";
      banner.style.display = "none";
    }
    lockWcIdentity(wrapper);
  }
  function buildWcBookedBanner() {
    var banner = document.createElement("div");
    banner.className = "contour-prefill-banner contour-welcome-consultation__booked";
    banner.style.display = "none";
    var badge = document.createElement("div");
    badge.className = "contour-prefill-banner__badge";
    badge.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
    banner.appendChild(badge);
    var content = document.createElement("div");
    content.className = "contour-prefill-banner__content";
    var title = document.createElement("p");
    title.className = "contour-prefill-banner__title";
    title.textContent = WC_BOOKED_TITLE;
    content.appendChild(title);
    var text = document.createElement("p");
    text.className = "contour-prefill-banner__text";
    content.appendChild(text);
    banner.appendChild(content);
    return banner;
  }
  function ensureWcEmbedStyle() {
    if (document.getElementById("contour-wc-embed-style")) return;
    var style = document.createElement("style");
    style.id = "contour-wc-embed-style";
    style.textContent = "#contour-welcome-consultation .contour-welcome-consultation__heading, #contour-welcome-consultation .contour-welcome-consultation__copy { display: none !important; }"
      + "#contour-welcome-consultation .contour-welcome-consultation__widget { height: auto; min-width: 0; }"
      + ".contour-welcome-consultation__frame { display: block; width: 100%; height: 560px; border: 0; background: transparent; }"
      + ".contour-welcome-consultation__waiting { margin: 0; padding: 14px 18px; border: 1px solid rgba(12, 49, 102, 0.12); border-radius: 12px; background: #FFFFFF; color: #3a3a3a; font-size: 14px; line-height: 1.5; }"
      + ".contour-welcome-consultation__booked { margin: 0; }"
      + ".contour-welcome-consultation__booked .contour-prefill-banner__text { margin: 0; }"
      + ".contour-welcome-consultation__locked-note { margin: 12px 0 0; color: #3a3a3a; font-size: 13px; line-height: 1.5; }"
      + ".contour-wc-locked { pointer-events: none; opacity: 0.55; }";
    document.head.appendChild(style);
  }
  function ensureWelcomeConsultationContainer() {
    var existing = formRoot.querySelector("#contour-welcome-consultation");
    if (existing) return existing;
    var wrapper = document.createElement("div");
    wrapper.id = "contour-welcome-consultation";
    wrapper.style.display = "none";
    var heading = document.createElement("div");
    heading.className = "contour-welcome-consultation__heading";
    heading.textContent = "Book Your Welcome Consultation";
    wrapper.appendChild(heading);
    var copy = document.createElement("p");
    copy.className = "contour-welcome-consultation__copy";
    copy.textContent = "New UCAT students are required to book a Welcome Consultation before a trial can be booked. Please register your consultation below before completing the rest of this form.";
    wrapper.appendChild(copy);
    var waiting = document.createElement("p");
    waiting.className = "contour-welcome-consultation__waiting";
    waiting.textContent = WC_WAITING_NOTE;
    waiting.style.display = "none";
    wrapper.appendChild(waiting);
    wrapper.appendChild(buildWcBookedBanner());
    var widgetContainer = document.createElement("div");
    widgetContainer.className = "contour-welcome-consultation__widget";
    wrapper.appendChild(widgetContainer);
    var lockedNote = document.createElement("p");
    lockedNote.className = "contour-welcome-consultation__locked-note";
    lockedNote.textContent = WC_LOCKED_NOTE;
    lockedNote.style.display = "none";
    wrapper.appendChild(lockedNote);
    // Pinned to Programs and Subjects, directly under the subject summary: UCAT is online, so the
    // campus section it used to follow stays hidden for exactly the students who book.
    wrapper.setAttribute("data-contour-section", "programs");
    var summary = ensureSubjectSummary();
    var submitBlock = formRoot.querySelector(".hs-submit");
    if (summary && summary.parentNode) {
      summary.parentNode.insertBefore(wrapper, summary.nextSibling);
    } else if (submitBlock && submitBlock.parentNode) {
      submitBlock.parentNode.insertBefore(wrapper, submitBlock);
    } else {
      formRoot.appendChild(wrapper);
    }
    return wrapper;
  }
  // The open-soon note renders at the UCAT intake note's anchor — directly
  // above the subjects summary — not in the scheduler's slot after Campus,
  // so the two yellow notes always sit in the same place (Amrit, 22 Aug).
  function ensureWcOpenSoonNote() {
    var existing = formRoot.querySelector("#contour-wc-open-soon-note");
    if (existing) return existing;
    var summary = ensureSubjectSummary();
    var note = document.createElement("p");
    note.id = "contour-wc-open-soon-note";
    note.className = "contour-welcome-consultation__waitlist-note contour-ucat-intake-note contour-welcome-consultation__open-soon-note";
    note.style.display = "none";
    summary.parentNode.insertBefore(note, summary);
    return note;
  }
  function renderWelcomeConsultation() {
    var wrapper = ensureWelcomeConsultationContainer();
    var ucat = isUcatSelected();
    var testprep = isTestprepSelected();
    // UCAT students can't book a consultation while enrolments are closed —
    // they see the waitlist note instead. Selective Entry is unaffected, so
    // both can be on screen at once when the two are selected together.
    var audiences = [];
    if (ucat && UCAT_ENROLMENTS_OPEN) audiences.push("UCAT");
    if (testprep) audiences.push("Selective & Scholarship");
    var bookable = wcBookableAudiences(audiences);
    // A booking made stands whatever is ticked afterwards.
    var showScheduler = bookable.length > 0 || wcEmbed.booked;
    var showOpenSoonNote = audiences.length > 0 && !showScheduler;
    var noteEl = ensureWcOpenSoonNote();
    if (noteEl) {
      noteEl.textContent = WC_OPEN_SOON_NOTE;
      noteEl.style.display = showOpenSoonNote ? "" : "none";
    }
    if (!showScheduler) {
      wrapper.style.display = "none";
      var idleWidget = wrapper.querySelector(".contour-welcome-consultation__widget");
      if (idleWidget) {
        idleWidget.innerHTML = "";
        idleWidget.style.display = "none";
      }
      return;
    }
    wrapper.style.display = "";
    var headingEl = wrapper.querySelector(".contour-welcome-consultation__heading");
    var copyEl = wrapper.querySelector(".contour-welcome-consultation__copy");
    if (headingEl) headingEl.style.display = "";
    if (copyEl) {
      copyEl.style.display = "";
      copyEl.textContent = "New " + audiences.join(" and ") + " students are required to book a Welcome Consultation before a trial can be booked. Please register your consultation below before completing the rest of this form.";
    }
    ensureWcEmbedStyle();
    listenForWcEmbed();
    watchWcIdentity();
    if (!wcEmbed.booked) {
      var schedulerContainer = wrapper.querySelector(".contour-welcome-consultation__widget");
      var waitingEl = wrapper.querySelector(".contour-welcome-consultation__waiting");
      var values = wcIdentity();
      if (!wcIdentityReady(values)) {
        schedulerContainer.style.display = "none";
        if (waitingEl) waitingEl.style.display = "";
        return;
      }
      var earlier = findWcBooking(values);
      if (!earlier) {
        if (waitingEl) waitingEl.style.display = "none";
        schedulerContainer.style.display = "";
        mountWcEmbed(schedulerContainer, bookable.indexOf("UCAT") === -1 ? WC_TESTPREP_PAGE : WC_EMBED_PAGE, bookable, values);
        return;
      }
      wcEmbed.booked = true;
      wcEmbed.restored = true;
      wcEmbed.values = values;
      wcEmbed.start = Number(earlier.start) || 0;
    }
    renderWcBooked(wrapper);
  }
  function subjectCodeToLabel(code) {
    var options = qAll(FIELD_SELECTORS.interestedSubjects);
    for (var i = 0; i < options.length; i++) {
      var parsed = parseStructuredSubjectValue(options[i].value);
      if (parsed && parsed.code === code) return optionLabelText(options[i]);
    }
    return code;
  }
  // The UCAT note used to sit inside the Welcome Consultation block, below the
  // subject summary. Amitav asked for it above "Your Subjects", so it is its
  // own element anchored to the summary — it has to be inserted before the
  // summary exists, hence ensureSubjectSummary() runs first.
  //
  // It stays a block note rather than an info tooltip like the Interview
  // Program one: it runs to several sentences, it tells the student what
  // submitting does rather than annotating a single subject, and a hover-only
  // bubble would never open on touch devices.
  function ensureUcatIntakeNote() {
    var existing = formRoot.querySelector("#contour-ucat-intake-note");
    if (existing) return existing;
    var summary = ensureSubjectSummary();
    var note = document.createElement("p");
    note.id = "contour-ucat-intake-note";
    note.className = "contour-welcome-consultation__waitlist-note contour-ucat-intake-note";
    note.style.display = "none";
    summary.parentNode.insertBefore(note, summary);
    return note;
  }
  function renderUcatIntakeNote() {
    var note = ensureUcatIntakeNote();
    var intake = getValue(FIELD_SELECTORS.intakeYear);
    var show = isUcatSelected() && !UCAT_ENROLMENTS_OPEN && intake === UCAT_NOTICE_INTAKE;
    note.textContent = UCAT_INTAKE_NOTE;
    note.style.display = show ? "" : "none";
  }
  function ensureSubjectSummary() {
    var existing = formRoot.querySelector("#contour-subject-summary");
    if (existing) return existing;
    var container = document.createElement("div");
    container.id = "contour-subject-summary";
    container.className = "contour-subject-summary";
    container.style.display = "none";
    var heading = document.createElement("div");
    heading.className = "contour-subject-summary__heading";
    heading.textContent = "Subjects Summary";
    container.appendChild(heading);
    var grid = document.createElement("div");
    grid.className = "contour-subject-summary__grid";
    container.appendChild(grid);
    var subjectsField = q(FIELD_SELECTORS.interestedSubjects);
    var subjectsWrap = subjectsField ? fieldWrapper(subjectsField) : null;
    // Anchored after the whole fieldset row, not after the field inside it:
    // when every option is held the row collapses (collapseEmptyFieldset),
    // and a summary sitting inside it vanished with the row even though the
    // trialing and enrolled chips are exactly what should still show there
    // (Amrit, 31 Aug 2026).
    var subjectsRow = subjectsWrap && subjectsWrap.closest ? subjectsWrap.closest("fieldset[class*=form-columns-]") : null;
    var summaryAnchor = subjectsRow || subjectsWrap;
    if (summaryAnchor && summaryAnchor.parentNode) {
      summaryAnchor.parentNode.insertBefore(container, summaryAnchor.nextSibling);
    } else {
      var submitBlock = formRoot.querySelector(".hs-submit");
      if (submitBlock && submitBlock.parentNode) {
        submitBlock.parentNode.insertBefore(container, submitBlock);
      } else {
        formRoot.appendChild(container);
      }
    }
    return container;
  }
  function renderSubjectSummary() {
    var container = ensureSubjectSummary();
    var grid = container.querySelector(".contour-subject-summary__grid");
    var interested = qAll(FIELD_SELECTORS.interestedSubjects + ":checked").filter(function (opt) {
      // Held subjects already sit in the Trialing/Enrolled columns below;
      // their hidden submission tick must not duplicate them up here.
      return !isHeldSubjectOption(opt);
    }).map(function (opt) {
      return optionLabelText(opt);
    });
    var trialing = prefetchedTrialSubjectCodes.map(subjectCodeToLabel);
    var enrolled = prefetchedEnrolledSubjectCodes.map(subjectCodeToLabel);
    var columns = [{
      title: "Your Interested Subject" + (interested.length === 1 ? "" : "s"),
      items: interested,
      chipClass: "contour-subject-chip--navy"
    }, {
      title: "Your trial subject" + (trialing.length === 1 ? "" : "s"),
      items: trialing,
      chipClass: "contour-subject-chip--lime"
    }, {
      title: "Your Enrolled Subject" + (enrolled.length === 1 ? "" : "s"),
      items: enrolled,
      chipClass: "contour-subject-chip--blue"
    }];
    grid.innerHTML = "";
    var visibleColumns = columns.filter(function (col) {
      return col.items.length > 0;
    });
    // One column: its title is the box heading and the per-column subheader
    // would just repeat it, so only the chips render. From two columns up
    // the box reverts to "Subjects Summary" with a subheader per section.
    // Re-evaluated every render, so a prefilled box (trialing/enrolled only)
    // grows headers the moment picking a subject adds a second column.
    var heading = container.querySelector(".contour-subject-summary__heading");
    heading.textContent = visibleColumns.length === 1 ? visibleColumns[0].title : "Subjects Summary";
    visibleColumns.forEach(function (col) {
      var colEl = document.createElement("div");
      colEl.className = "contour-subject-summary__col";
      if (visibleColumns.length > 1) {
        var title = document.createElement("div");
        title.className = "contour-subject-summary__col-title";
        title.textContent = headerLabel(col.title);
        colEl.appendChild(title);
      }
      var chips = document.createElement("div");
      chips.className = "contour-subject-summary__chips";
      col.items.forEach(function (label) {
        var chip = document.createElement("span");
        chip.className = "contour-subject-chip " + col.chipClass;
        chip.textContent = label;
        chips.appendChild(chip);
      });
      colEl.appendChild(chips);
      grid.appendChild(colEl);
    });
    container.style.display = visibleColumns.length ? "" : "none";
  }
  function attachListeners() {
    var locationEl = q(FIELD_SELECTORS.location);
    if (locationEl) {
      locationEl.addEventListener("change", function () {
        clearRegionWhenNotApplicable();
        enhanceRegionField();
        evaluateProgramInterestOptions();
        evaluateInterestedSubjectsOptions();
        evaluateCampusOptions();
        evaluateYearLevelOptions();
        evaluateSchoolFieldVisibility();
        evaluateIntakeYearDependents();
        renderWelcomeConsultation();
        applyPendingPrefill();
      });
    }
    qAll(FIELD_SELECTORS.programInterest).forEach(function (el) {
      el.addEventListener("change", function () {
        if (!isProgrammaticEdit()) programCardsTouched = true;
        evaluateInterestedSubjectsOptions();
        evaluateCampusOptions();
        renderProgramNudge();
        renderWelcomeConsultation();
        applyPendingPrefill();
      });
    });
    qAll(FIELD_SELECTORS.interestedSubjects).forEach(function (el) {
      el.addEventListener("change", function () {
        evaluateSubjectExclusions();
        renderWelcomeConsultation();
        renderSubjectSummary();
        renderUcatIntakeNote();
      });
    });
    var yearLevelEl = q(FIELD_SELECTORS.yearLevel);
    if (yearLevelEl) {
      yearLevelEl.addEventListener("change", function () {
        evaluateProgramInterestOptions();
        evaluateInterestedSubjectsOptions();
        updateSchoolFieldGraduateMode();
        applyPendingPrefill();
      });
    }
    var intakeYearEl = q(FIELD_SELECTORS.intakeYear);
    if (intakeYearEl) {
      intakeYearEl.addEventListener("change", function () {
        evaluateProgramInterestOptions();
        evaluateInterestedSubjectsOptions();
        evaluateYearLevelOptions();
        evaluateIntakeYearDependents();
        renderSubjectSummary();
        renderUcatIntakeNote();
        applyPendingPrefill();
      });
    }
  }
  /* Served from this repo's GitHub Pages, built by data/build-schools-json.py
     out of data/source/lms-schools-comprehensive.csv. It used to be a text
     file uploaded to Webflow, which minted a fresh CDN URL on every edit and
     so needed a code change to refresh the list (Luke, 10 Sep 2026).

     The filename is versioned because production and staging run different
     builds of this script: a shape change ships as -v2 and leaves the
     production build reading the file it was written against. */
  var SCHOOL_LIST_URL = "https://contour-tech.github.io/contour-education-signup-form-hubspot/data/schools-v2.json";
  var schoolListCache = null;
  var schoolListPromise = null;
  function loadSchoolList() {
    if (schoolListCache) return Promise.resolve(schoolListCache);
    if (schoolListPromise) return schoolListPromise;
    schoolListPromise = fetch(SCHOOL_LIST_URL).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (list) {
      schoolListCache = list;
      return list;
    }).catch(function (err) {
      console.warn("Contour Form 1 logic: failed to load school list —", err);
      schoolListCache = [];
      return schoolListCache;
    });
    return schoolListPromise;
  }
  function ensureSchoolNotFoundHint() {
    var input = q(FIELD_SELECTORS.schoolText);
    var wrap = input ? fieldWrapper(input) : null;
    if (!wrap) return null;
    var existing = wrap.querySelector("#contour-school-not-found");
    if (existing) return existing;
    if (!document.getElementById("contour-school-hint-styles")) {
      var style = document.createElement("style");
      style.id = "contour-school-hint-styles";
      style.textContent = ".hs-form .contour-school-not-found { display: flex; align-items: flex-start; gap: 8px; margin: 8px 0 0; padding: 10px 12px; border: 1px solid #cfe0ff; border-radius: 10px; background: #F2F7FF; color: #0C3166; font-size: 13px; line-height: 1.45; font-weight: 600; }" +
        ".hs-form .contour-school-not-found__icon { flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 16px; height: 16px; margin-top: 1px; border-radius: 50%; background: #3478F7; color: #FFFFFF; font-size: 11px; font-weight: 700; line-height: 1; }";
      document.head.appendChild(style);
    }
    var hint = document.createElement("p");
    hint.id = "contour-school-not-found";
    hint.className = "contour-school-not-found";
    hint.style.display = "none";
    // Announced politely so a screen reader hears it when a search dead-ends,
    // without stealing focus from the input mid-typing.
    hint.setAttribute("role", "status");
    hint.setAttribute("aria-live", "polite");
    var icon = document.createElement("span");
    icon.className = "contour-school-not-found__icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "i";
    hint.appendChild(icon);
    var text = document.createElement("span");
    text.className = "contour-school-not-found__text";
    hint.appendChild(text);
    var searchWrap = input.closest(".contour-school-search");
    var anchor = searchWrap || input;
    if (anchor.parentNode) anchor.parentNode.insertBefore(hint, anchor.nextSibling);
    else wrap.appendChild(hint);
    return hint;
  }
  // mode: "typing" while the query is too short to search, "notfound" once a
  // search came back empty, false to hide. Both messages push the student to
  // keep typing — stopping at a few characters and giving up is the case this
  // is here to prevent.
  function setSchoolNotFoundHint(mode) {
    var hint = ensureSchoolNotFoundHint();
    if (!hint) return;
    if (mode) {
      hint.querySelector(".contour-school-not-found__text").textContent =
        mode === "notfound" ? schoolNotFoundHint() : schoolTypeMoreHint();
    }
    hint.style.display = mode ? "" : "none";
  }
  // Page-header CSS is the live copy, so a rule the form needs has to arrive
  // with the script rather than from css/form1.css.
  function injectSchoolSuburbStyles() {
    if (document.getElementById("contour-school-suburb-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-school-suburb-styles";
    style.textContent = ".hs-form .contour-school-search__suburb { margin-left: 8px; color: #6b7280; font-size: 0.85em; font-weight: 500; }";
    document.head.appendChild(style);
  }
  function enhanceSchoolSearch() {
    var input = q(FIELD_SELECTORS.schoolText);
    if (!input) return;
    if (input.closest(".contour-school-search")) return;
    var codeInput = q(FIELD_SELECTORS.schoolCode);
    var acaraInput = q(FIELD_SELECTORS.acaraId);
    var lmsInput = q(FIELD_SELECTORS.lmsSchoolId);
    var wrapper = document.createElement("div");
    wrapper.className = "contour-school-search";
    input.parentNode.insertBefore(wrapper, input);
    wrapper.appendChild(input);
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("autocomplete", "off");
    injectSchoolSuburbStyles();
    var listbox = document.createElement("ul");
    listbox.className = "contour-school-search__listbox";
    listbox.setAttribute("role", "listbox");
    listbox.id = "contour-school-listbox";
    listbox.hidden = true;
    wrapper.appendChild(listbox);
    input.setAttribute("aria-controls", listbox.id);
    var MIN_CHARS = SCHOOL_MIN_SEARCH_CHARS;
    var MAX_RESULTS = 50;
    var activeIndex = -1;
    var currentMatches = [];
    function normalize(s) {
      return s.toLowerCase().trim();
    }
    /* Schools and universities share one list, told apart by `type`: CRICOS
       rows are "University", ACARA rows are Primary/Secondary/Combined/
       Special. A Graduated student is asked for their university, so their
       old high school must not be offered — and everyone else the reverse
       (Aditya, 10 Sep 2026). */
    function inScope(school) {
      return isUniversityEntry(school) === isGraduatedSelected();
    }
    /* Location gates schools only. A university is chosen nationally — a
       Melbourne student can be enrolled at UNSW — and there are 42 of them in
       the whole list, so state is not a useful narrowing there. */
    function locationMatches(school, location) {
      if (isUniversityEntry(school)) return true;
      return !!location && school.state === location;
    }
    function matchesQueryAndLocation(school, query, location) {
      if (!inScope(school) || !locationMatches(school, location)) return false;
      if (normalize(school.name).indexOf(query) !== -1) return true;
      // a school's other names (schools-v2.json "aka", from data/school-code-overrides.json "names"): a school spelled its own
      // way is still found by the name families type (The Mac.Robertson Girls' High School, Rae Ng 12 Nov 2026)
      return (school.aka || []).some(function (a) {
        return normalize(a).indexOf(query) !== -1;
      });
    }
    function tokenize(s) {
      return normalize(s).split(/[^a-z0-9]+/).filter(function (w) {
        return w.length > 0;
      });
    }
    function levenshtein(a, b) {
      var m = a.length, n = b.length;
      if (m === 0) return n;
      if (n === 0) return m;
      var prev = new Array(n + 1);
      var curr = new Array(n + 1);
      for (var j = 0; j <= n; j++) prev[j] = j;
      for (var i = 1; i <= m; i++) {
        curr[0] = i;
        for (var j2 = 1; j2 <= n; j2++) {
          var cost = a.charAt(i - 1) === b.charAt(j2 - 1) ? 0 : 1;
          curr[j2] = Math.min(prev[j2] + 1, curr[j2 - 1] + 1, prev[j2 - 1] + cost);
        }
        var tmp = prev;
        prev = curr;
        curr = tmp;
      }
      return prev[n];
    }
    function typoTolerance(len) {
      if (len <= 3) return 0;
      if (len <= 6) return 1;
      return 2;
    }
    function fuzzyWordMatches(queryWord, nameWord) {
      if (nameWord.indexOf(queryWord) === 0) return true;
      var tolerance = typoTolerance(queryWord.length);
      if (tolerance === 0) return false;
      return levenshtein(queryWord, nameWord) <= tolerance;
    }
    function fuzzyMatchesQueryAndLocation(school, queryWords, location) {
      if (!inScope(school) || !locationMatches(school, location)) return false;
      var nameWords = tokenize([school.name].concat(school.aka || []).join(" "));
      return queryWords.every(function (qw) {
        return nameWords.some(function (nw) {
          return fuzzyWordMatches(qw, nw);
        });
      });
    }
    /* Universities are searched nationally but ordered by home state: the
       student's own state at the top, the rest under it. A graduate is most
       often at a university in the state they just picked, so it should be the
       first thing they see — and interstate and online study are common enough
       that hiding the others would cost more than the ordering saves (Amrit,
       11 Sep 2026). Schools are already state-filtered, so this is a no-op for
       them. */
    function localFirst(matches, location) {
      if (!location || matches.length < 2) return matches;
      var local = [];
      var rest = [];
      matches.forEach(function (school) {
        if (school.state === location) local.push(school);else rest.push(school);
      });
      return local.concat(rest);
    }
    function searchSchools(list, query, location) {
      var exact = list.filter(function (school) {
        return matchesQueryAndLocation(school, query, location);
      });
      if (exact.length > 0) return localFirst(exact, location);
      var queryWords = tokenize(query);
      if (queryWords.length === 0) return [];
      return localFirst(list.filter(function (school) {
        return fuzzyMatchesQueryAndLocation(school, queryWords, location);
      }), location);
    }
    // For Graduated students "Gap Year/Not in University" behaves like a
    // list entry: it appears (first) only when the typed query matches it —
    // never by default.
    function withGradQuickMatch(matches, query) {
      if (!isGraduatedSelected()) return matches;
      var nameNorm = normalize(GRAD_QUICK_VALUE);
      var hit = nameNorm.indexOf(query) !== -1;
      if (!hit) {
        var queryWords = tokenize(query);
        var nameWords = tokenize(GRAD_QUICK_VALUE);
        hit = queryWords.length > 0 && queryWords.every(function (qw) {
          return nameWords.some(function (nw) {
            return fuzzyWordMatches(qw, nw);
          });
        });
      }
      if (!hit) return matches;
      return [{
        name: GRAD_QUICK_VALUE,
        school_code: "",
        acara_id: ""
      }].concat(matches.filter(function (school) {
        return school.name !== GRAD_QUICK_VALUE;
      }));
    }
    /* 166 school names repeat inside a single state — same name, different
       campus, and nothing on screen to tell them apart. The suburb is only
       drawn where a name actually repeats in the results being shown, so the
       common case stays a plain list of names (Amrit, 11 Sep 2026). */
    function duplicatedNames(matches) {
      var counts = {};
      matches.forEach(function (school) {
        var key = normalize(school.name);
        counts[key] = (counts[key] || 0) + 1;
      });
      return counts;
    }
    function renderResults(matches) {
      listbox.innerHTML = "";
      currentMatches = matches;
      activeIndex = -1;
      var nameCounts = duplicatedNames(matches);
      if (matches.length === 0) {
        listbox.hidden = true;
        input.setAttribute("aria-expanded", "false");
        // Nothing matched — this is the moment the fallback instruction is
        // actually useful, so surface it under the field.
        setSchoolNotFoundHint("notfound");
        return;
      }
      setSchoolNotFoundHint(false);
      matches.forEach(function (school, i) {
        var li = document.createElement("li");
        li.className = "contour-school-search__option";
        li.id = "contour-school-option-" + i;
        li.setAttribute("role", "option");
        li.setAttribute("aria-selected", "false");
        li.textContent = school.name;
        if (school.suburb && nameCounts[normalize(school.name)] > 1) {
          var suburb = document.createElement("span");
          suburb.className = "contour-school-search__suburb";
          suburb.textContent = school.suburb;
          li.appendChild(suburb);
          // Concatenated text would be read as one run, so the accessible name
          // is spelled out with the separator a sighted reader sees as spacing.
          li.setAttribute("aria-label", school.name + ", " + school.suburb);
        }
        li.addEventListener("mousedown", function (e) {
          e.preventDefault();
          selectSchool(school);
        });
        listbox.appendChild(li);
      });
      listbox.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    var suppressNextInputEvent = false;
    function closeListbox() {
      listbox.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      activeIndex = -1;
    }
    function setHiddenField(el, value) {
      if (!el) return;
      el.value = value || "";
      el.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      el.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    }
    function selectSchool(school) {
      input.value = school.name;
      // acara_id is a NUMBER field in HubSpot: a university's CRICOS code (00120C) there stops the embed sending the form, with
      // the error on a hidden field, so a university pick leaves it empty and keeps its name and short code (28 Oct 2026)
      setHiddenField(acaraInput, /^\d{1,5}$/.test(String(school.acara_id || "")) ? school.acara_id : "");
      setHiddenField(codeInput, school.school_code);
      // a university's LMS School UUID (schools-v2.json), so the sign-up links the student to it (an ACARA school has none here:
      // it links by acara_id), 28 Oct 2026
      setHiddenField(lmsInput, school.lms_school_uuid || "");
      closeListbox();
      setSchoolNotFoundHint(false);
      suppressNextInputEvent = true;
      input.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      input.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    }
    function moveActive(delta) {
      if (currentMatches.length === 0) return;
      activeIndex = (activeIndex + delta + currentMatches.length) % currentMatches.length;
      var options = listbox.querySelectorAll(".contour-school-search__option");
      options.forEach(function (opt, i) {
        opt.setAttribute("aria-selected", i === activeIndex ? "true" : "false");
      });
      input.setAttribute("aria-activedescendant", "contour-school-option-" + activeIndex);
      options[activeIndex].scrollIntoView({
        block: "nearest"
      });
    }
    input.addEventListener("input", function () {
      if (suppressNextInputEvent) {
        suppressNextInputEvent = false;
        return;
      }
      var query = normalize(input.value);
      if (query.length < MIN_CHARS) {
        closeListbox();
        setSchoolNotFoundHint(query.length > 0 ? "typing" : false);
        if (codeInput && codeInput.value) setHiddenField(codeInput, "");
        if (acaraInput && acaraInput.value) setHiddenField(acaraInput, "");
        if (lmsInput && lmsInput.value) setHiddenField(lmsInput, "");
        return;
      }
      if (codeInput && codeInput.value) setHiddenField(codeInput, "");
      if (acaraInput && acaraInput.value) setHiddenField(acaraInput, "");
      if (lmsInput && lmsInput.value) setHiddenField(lmsInput, "");
      loadSchoolList().then(function (list) {
        var currentLocation = getValue(FIELD_SELECTORS.location);
        var matches = searchSchools(list, query, currentLocation).slice(0, MAX_RESULTS);
        renderResults(withGradQuickMatch(matches, query));
      });
    });
    input.addEventListener("keydown", function (e) {
      if (listbox.hidden && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
        var query = normalize(input.value);
        if (query.length >= MIN_CHARS) {
          loadSchoolList().then(function (list) {
            var currentLocation = getValue(FIELD_SELECTORS.location);
            renderResults(withGradQuickMatch(searchSchools(list, query, currentLocation).slice(0, MAX_RESULTS), query));
          });
        }
        return;
      }
      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          moveActive(1);
          break;

        case "ArrowUp":
          e.preventDefault();
          moveActive(-1);
          break;

        case "Enter":
          if (activeIndex >= 0 && currentMatches[activeIndex]) {
            e.preventDefault();
            selectSchool(currentMatches[activeIndex]);
          }
          break;

        case "Escape":
          closeListbox();
          break;
      }
    });
    input.addEventListener("blur", function () {
      setTimeout(closeListbox, 100);
    });
    document.addEventListener("click", function (e) {
      if (!wrapper.contains(e.target)) closeListbox();
    });
    // Helper-text quick links fill through the same path as a dropdown pick
    // so HubSpot's native required-field error clears.
    schoolQuickFillHook = function (name) {
      selectSchool({
        name: name,
        school_code: "",
        acara_id: ""
      });
    };
    loadSchoolList();
  }
  function watchSchoolFieldRerender() {
    // HubSpot v2 embeds re-render a field's DOM when native validation fires,
    // destroying the injected combobox — detect that and re-apply.
    var observer = new MutationObserver(function () {
      var input = q(FIELD_SELECTORS.schoolText);
      if (input && !input.closest(".contour-school-search")) {
        enhanceSchoolSearch();
        evaluateIntakeYearDependents();
      }
    });
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  /* =========================================================
     YOUR REGION — dropdown over a single-line text property
     -----------------------------------------------------------
     `state` is a text property, so the HubSpot form editor can only render it
     as a free-text box. Free text would drift away from the region codes the
     matrix keys on, so the text input stays as the value carrier (HubSpot
     serialises and validates it exactly as before) and a <select> is injected
     in front of it. Picking an option writes the code into the input and
     fires input/change, which is what keeps HubSpot's own state — and its
     required-field error — in step.
  ========================================================= */
  function injectRegionStyles() {
    if (document.getElementById("contour-region-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-region-styles";
    // The input is visually hidden rather than display:none so it stays a
    // real, focusable form control: HubSpot focuses it when its required
    // error fires, and enhanceRegionField() bounces that focus to the select.
    // The header CSS sizes .hs-input with !important, so every dimension here
    // has to match it — without that the input stays a full-width, clipped but
    // still clickable overlay sitting on top of the select.
    style.textContent = ".hs-form .contour-region { width: 100%; box-sizing: border-box; }" + '.hs-form select.contour-region__select:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { width: 100% !important; }' + '.hs-form input.contour-region__value:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { position: absolute !important; width: 1px !important; height: 1px !important; min-width: 0 !important; min-height: 0 !important; padding: 0 !important; margin: -1px !important; border: 0 !important; overflow: hidden; clip: rect(0 0 0 0); clip-path: inset(50%); white-space: nowrap; pointer-events: none; }';
    document.head.appendChild(style);
  }
  function regionsForLocation(location) {
    return REGIONS_BY_LOCATION[location] || null;
  }
  function regionOptionsForLocation(location) {
    var regions = regionsForLocation(location);
    if (!regions) return null;
    return regions.concat([{
      code: REGION_OTHER_CODE,
      name: REGION_OTHER_NAME
    }]);
  }
  // Prefilled and hand-entered values arrive as either a code or a region
  // name, so accept both and normalise to the code.
  function regionCodeForValue(options, value) {
    var wanted = String(value || "").trim().toLowerCase();
    if (!wanted) return "";
    for (var i = 0; i < options.length; i++) {
      if (options[i].code.toLowerCase() === wanted) return options[i].code;
      if (options[i].name.toLowerCase() === wanted) return options[i].code;
    }
    return "";
  }
  function setRegionValue(input, value) {
    input.value = value || "";
    input.dispatchEvent(new Event("input", {
      bubbles: true
    }));
    input.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }
  function enhanceRegionField() {
    var input = q(FIELD_SELECTORS.region);
    if (!input || input.type === "hidden") return;
    var location = getValue(FIELD_SELECTORS.location);
    var options = regionOptionsForLocation(location);
    var group = input.closest(".contour-region");
    if (group) {
      // Already enhanced. Rebuild only when the location moved to a different
      // region set, so the options match the country that's now selected.
      if (group.getAttribute("data-contour-region-location") === location) return;
      group.parentNode.insertBefore(input, group);
      group.parentNode.removeChild(group);
      input.classList.remove("contour-region__value");
    }
    // No region list for this location: leave HubSpot's own text input alone.
    if (!options) return;
    var parent = input.parentElement;
    if (!parent) return;
    group = document.createElement("div");
    group.className = "contour-region";
    group.setAttribute("data-contour-region-location", location);
    var select = document.createElement("select");
    select.className = "hs-input contour-region__select";
    select.setAttribute("aria-label", "Your Region");
    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = REGION_PLACEHOLDER;
    // Disabled, like the placeholder on every HubSpot select on this form: it
    // is what the closed box reads before a choice is made, not a choice.
    placeholder.disabled = true;
    select.appendChild(placeholder);
    options.forEach(function (region) {
      var opt = document.createElement("option");
      opt.value = region.code;
      opt.textContent = region.name;
      select.appendChild(opt);
    });
    parent.insertBefore(group, input);
    group.appendChild(select);
    group.appendChild(input);
    input.classList.add("contour-region__value");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("tabindex", "-1");
    function syncSelectFromInput() {
      var code = regionCodeForValue(options, input.value);
      select.value = code;
      // A name (or anything unrecognised) came in from elsewhere — rewrite it
      // as the code so what gets submitted always matches the matrix.
      if (code !== (input.value || "").trim()) setRegionValue(input, code);
    }
    syncSelectFromInput();
    select.addEventListener("change", function () {
      setRegionValue(input, select.value);
    });
    // Prefill writes straight into the input; mirror it onto the select.
    input.addEventListener("change", syncSelectFromInput);
    input.addEventListener("focus", function () {
      // The carrier input is clipped to 1px on top of the select, so the page
      // is already in the right place — bouncing without preventScroll adds a
      // second, redundant jump.
      focusQuietly(select);
    });
  }
  function watchRegionField() {
    // The field is conditional on Your Location, so it isn't in the DOM at
    // init, and HubSpot re-renders it whenever native validation fires — the
    // same behaviour watchSchoolFieldRerender() handles. enhanceRegionField()
    // is idempotent, so its own mutations no-op on the next callback.
    var observer = new MutationObserver(function () {
      enhanceRegionField();
    });
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  // Switching away from a location that has regions leaves a stale code on a
  // field the student can no longer see, so blank it on the way out.
  function clearRegionWhenNotApplicable() {
    var input = q(FIELD_SELECTORS.region);
    if (!input || !input.value) return;
    if (regionsForLocation(getValue(FIELD_SELECTORS.location))) return;
    setRegionValue(input, "");
  }
  /* =========================================================
     ERROR FOCUS AND SCROLL
     -----------------------------------------------------------
     Each submit gate below blocks the form on its own, so without a single
     owner for "where does the page go now" they contradict each other: the
     scroll batch picks the topmost error while whichever gate happens to be
     registered last wins the focus() call, leaving the caret in a different
     field from the one on screen. A bare focus() also scrolls its element
     into view instantly, so the smooth scroll a tick later starts from the
     wrong place and glides away from where it just jumped.

     reportFieldError() takes both halves together, batches every gate that
     fires on the same submit, and moves the page exactly once: to the first
     error in document order, caret in that same field, scroll suppressed on
     the focus so the only movement is the one smooth scroll.
     ========================================================= */
  var pendingErrorReports = null;
  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function focusQuietly(el) {
    if (!el || !el.focus) return;
    // Browsers that ignore the options object simply scroll as before rather
    // than throwing; the catch is for the ones that do throw on it.
    try {
      el.focus({
        preventScroll: true
      });
    } catch (e) {
      el.focus();
    }
  }
  // The control the caret should land on for a field. Not just the first
  // input in the wrapper: the school field, the internal-only dropdowns and
  // the region field all keep their real control in the DOM but off screen
  // behind an injected combobox or select, and focusing one of those looks
  // exactly like the form ignoring the click.
  function focusTargetIn(wrap) {
    if (!wrap || !wrap.querySelectorAll) return null;
    var candidates = wrap.querySelectorAll("input, select, textarea");
    var fallback = null;
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (el.disabled || el.type === "hidden") continue;
      if (!fallback) fallback = el;
      if (el.getClientRects && el.getClientRects().length === 0) continue;
      return el;
    }
    // Nothing reported a box — an environment without layout rather than a
    // field with nothing focusable in it. Focusing the first candidate is
    // still better than leaving the caret where the submit button was.
    return fallback;
  }
  // Centring a field taller than the screen puts the message that explains
  // the problem below the fold — the subjects grid does exactly that. Centre
  // the message itself in that case, which still keeps the field in shot.
  function scrollTargetFor(anchor) {
    if (!anchor || !anchor.getBoundingClientRect) return anchor;
    var viewport = window.innerHeight || 0;
    if (!viewport || anchor.getBoundingClientRect().height <= viewport * 0.8) return anchor;
    var lists = anchor.querySelectorAll(".hs-error-msgs");
    for (var i = 0; i < lists.length; i++) {
      if (lists[i].getClientRects().length > 0) return lists[i];
    }
    return anchor;
  }
  function reportFieldError(anchorEl, focusEl) {
    var anchor = anchorEl || focusEl;
    if (!anchor) return;
    var report = {
      anchor: anchor,
      focus: focusEl || null
    };
    if (pendingErrorReports) {
      pendingErrorReports.push(report);
      return;
    }
    pendingErrorReports = [report];
    setTimeout(function () {
      var reports = pendingErrorReports;
      pendingErrorReports = null;
      var best = reports[0];
      for (var i = 1; i < reports.length; i++) {
        // Document order, not viewport position: "the first problem on the
        // page" is the same answer wherever the student is currently
        // scrolled to, and two errors can share a scroll offset.
        if (best.anchor.compareDocumentPosition(reports[i].anchor) & Node.DOCUMENT_POSITION_PRECEDING) {
          best = reports[i];
        }
      }
      var target = scrollTargetFor(best.anchor);
      noteIntentionalScroll();
      if (target && target.scrollIntoView) target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center"
      });
      focusQuietly(best.focus);
    }, 0);
  }
  /* =========================================================
     FORM-LEVEL ERROR SUMMARY
     -----------------------------------------------------------
     HubSpot's "Please complete all required fields." rollup renders with the
     same .hs-error-msgs markup as a single field's error, so at the bottom of
     a column of red lines it reads as one more of them rather than as the
     summary of them all. Restyled into an alert card — badge, tinted panel,
     heavier text — so it separates from the field errors it is summarising
     (Amrit, 20 Aug 2026).

     Tagged from JS rather than styled straight off HubSpot's own class name:
     the rollup is the only .hs-error-msgs list that sits outside a field
     wrapper, and that structural test survives the embed bundle renaming
     things. .hs_error_rollup is still trusted first where it is present.
     ========================================================= */
  var ERROR_ROLLUP_CLASS = "contour-error-rollup";
  function injectErrorRollupStyles() {
    if (document.getElementById("contour-error-rollup-styles")) return;
    var card = ".hs-form ." + ERROR_ROLLUP_CLASS;
    var style = document.createElement("style");
    style.id = "contour-error-rollup-styles";
    style.textContent = "" + card + " { display: flex; align-items: center; gap: 12px; box-sizing: border-box; margin: 1.5rem 0 0 !important; padding: 14px 18px !important; border: 1px solid rgba(200, 16, 46, 0.22); border-left: 4px solid #c8102e; border-radius: 12px; background: #FDF3F4; box-shadow: 0 1px 3px rgba(200, 16, 46, 0.08); list-style: none; }" + card + "::before { content: \"!\"; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 22px; height: 22px; border-radius: 50%; background: #c8102e; color: #FFFFFF; font-size: 13px; font-weight: 700; line-height: 1; }" + card + " ul, " + card + " .hs-error-msgs { margin: 0 !important; padding: 0 !important; list-style: none; }" +
      // The page header sets .hs-form .hs-error-msgs li { display: block;
      // width: 100% } with !important, which would push the badge out of a flex
      // row, so the width has to be handed back explicitly.
      card + " li, " + card + " label { width: auto !important; flex: 1 1 auto; margin: 0 !important; padding: 0 !important; color: #8A0C22 !important; font-size: 0.95rem !important; font-weight: 600 !important; line-height: 1.4 !important; }" + "@media (prefers-reduced-motion: no-preference) { " + card + " { animation: contour-rollup-in 0.22s ease-out; } }" + "@keyframes contour-rollup-in { from { opacity: 0; transform: translateY(-4px); } to { opacity: 1; transform: none; } }";
    document.head.appendChild(style);
  }
  function tagErrorRollup() {
    if (!formRoot) return;
    var lists = formRoot.querySelectorAll(".hs-error-msgs");
    for (var i = 0; i < lists.length; i++) {
      var list = lists[i];
      var host = list.closest(".hs_error_rollup");
      // A field's own error always lives inside that field's wrapper, whether
      // HubSpot rendered it or one of the gates above appended it. Anything
      // left over is the form-level rollup.
      if (!host && list.closest("." + FIELD_WRAPPER_CLASS)) continue;
      var card = host || list;
      if (!card.classList.contains(ERROR_ROLLUP_CLASS)) card.classList.add(ERROR_ROLLUP_CLASS);
      // HubSpot only draws this after a post came back rejected, so it is also
      // the signal that the button should stop saying "Submitting…". Our own
      // summary stands down so the two can never stack.
      markSubmitBusy(false);
      hideFormErrorSummary();
    }
  }
  function watchErrorRollup() {
    // HubSpot builds the rollup fresh on each failed submit and drops it again
    // on the next render, so the class is re-applied rather than set once.
    // Only childList is observed, so adding the class cannot re-trigger this.
    tagErrorRollup();
    var observer = new MutationObserver(tagErrorRollup);
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  /* =========================================================
     SUBMIT GATE — one pass, every error at once
     -----------------------------------------------------------
     Each check used to own a submit listener that called
     stopImmediatePropagation(), so the first failure killed every later check
     as well as HubSpot's own validation. A student with three problems was
     shown them one submit at a time, and HubSpot's required-field messages
     could never appear in the same round as ours — which also meant the form
     level summary never rendered when one of our checks was the blocker.

     Every check registers here instead. One capture-phase listener runs all
     of them, shows all their errors, and blocks once. HubSpot's own required
     fields join the same pass: they are found from the native asterisk and
     nudged into drawing their message with a synthetic blur/focusout, which
     is how HubSpot renders it normally — confirmed against the live staging
     form, where it needs no submit to fire.
     ========================================================= */
  var submitValidators = [];
  var submitGateBound = false;
  // { isValid: fn -> bool, showError: fn, anchor: fn -> field wrapper }
  function registerSubmitValidator(validator) {
    submitValidators.push(validator);
    if (submitGateBound || !formRoot) return;
    submitGateBound = true;
    formRoot.addEventListener("submit", runSubmitGate, true);
  }
  // Real visibility, not just this element's own inline flag: a field inside a
  // section that has not been disclosed yet is display:none two levels up, and
  // every check has to read that as absent rather than as unanswered.
  function isElementVisible(el) {
    if (!el) return false;
    // A field resting behind the inactive person tab is hidden presentation,
    // not an absent field — it still has to be answered, and the error
    // summary brings its tab forward. Without this the gate would wave an
    // empty Student tab through.
    if (el.closest && el.closest("[data-contour-tab-hidden]")) return true;
    if (el.getClientRects && el.getClientRects().length > 0) return true;
    if (el.offsetParent) return true;
    // Nothing has layout in a headless harness, so fall back to walking the
    // inline display flags this file sets itself.
    for (var node = el; node && node.style; node = node.parentElement) {
      if (node.style.display === "none" || node.hidden) return false;
    }
    return true;
  }
  // Judged on the controls that actually carry a submitted value. The school
  // combobox's search box holds display text with no name, and HubSpot's
  // intl-phone group pairs the number with a country select that always has a
  // value, so both would otherwise read as answered while empty.
  /* The school box is a search, not a text field: every keystroke leaves a
     value behind, and the generic "has a value" test read the first letter as
     an answer — enough to mark Academic Details finished, fold it, and file
     the summary as "VIC · Year 9 · 2026 intake · d" (Amrit, 23 Aug).

     It counts as answered once the student has landed on something: a school
     picked from the list (which fills the hidden code), or a name long enough
     to search on that they have since moved on from. While the caret is still
     in the box they are mid-word, whatever is in there. Submission is
     unchanged — any non-empty name is still accepted, since plenty of schools
     are not on the list. */
  function schoolAnswerSettled(input) {
    // The visible box has the last word. HubSpot ships this form with
    // school_code defaulted to "NULL" and acara_id to "1", so the hidden
    // mirrors read as an answered school from first paint — which marked
    // Academic Details complete before anyone had typed a character. They
    // still settle the question early for a picked suggestion, but only over
    // a name that is actually on screen (Amrit, 23 Aug 2026).
    var typed = (input.value || "").trim();
    if (typed === "") return false;
    if (getValue(FIELD_SELECTORS.schoolCode) || getValue(FIELD_SELECTORS.acaraId) || getValue(FIELD_SELECTORS.lmsSchoolId)) return true;
    if (typed.length < SCHOOL_MIN_SEARCH_CHARS) return false;
    return document.activeElement !== input;
  }
  /* "Answered" and "answered acceptably" are different questions. HubSpot
     draws its verdict on a field into the field's own error list, and it does
     so synchronously on blur — so a visible message IS the verdict, with no
     race to beat. Completeness reads it: a card holding a rejected answer is
     not a finished card, however non-empty its fields are. Without this, an
     email of "ahsdj" folded Contact Information behind a lime tick with
     HubSpot's own "Please enter a valid email address." still inside it
     (Angad, 24 Aug 2026). display is read rather than geometry so the check
     keeps working inside a folded card. */
  function fieldWrapperInvalid(wrap) {
    if (!wrap || !wrap.querySelectorAll) return false;
    var lists = wrap.querySelectorAll(".hs-error-msgs");
    for (var i = 0; i < lists.length; i++) {
      if (lists[i].style.display === "none") continue;
      if ((lists[i].textContent || "").trim() === "") continue;
      return true;
    }
    return false;
  }
  function fieldWrapperAnswered(wrap) {
    if (!wrap || !wrap.querySelectorAll) return true;
    var school = wrap.querySelector('input[name="school_text"]');
    if (school) return schoolAnswerSettled(school);
    var tel = wrap.querySelector('input[type="tel"]');
    if (tel) {
      // The hidden mirror carries what actually gets submitted, so it settles
      // this outright when HubSpot has accepted a number.
      var mirror = wrap.querySelector('input[type="hidden"][name]');
      if (mirror && (mirror.value || "").trim() !== "") return true;
      // Otherwise judge the visible box on its national digits: the intl-phone
      // widget seeds it with the dial code, so an untouched field reads "+61 "
      // rather than empty and would count as answered. phoneNationalDigits()
      // takes the longest matching code off the front, which beats guessing at
      // a length — +1, +61 and +212 are all real.
      return phoneNationalDigits((tel.value || "").trim()) !== "";
    }
    var boxes = wrap.querySelectorAll('input[name][type="checkbox"], input[name][type="radio"]');
    if (boxes.length > 0) {
      for (var i = 0; i < boxes.length; i++) {
        if (boxes[i].checked) return true;
      }
      return false;
    }
    var controls = wrap.querySelectorAll("input[name], select[name], textarea[name]");
    for (var j = 0; j < controls.length; j++) {
      if (controls[j].disabled) continue;
      if ((controls[j].value || "").trim() !== "") return true;
    }
    return false;
  }
  function nativeRequiredFailures() {
    if (!formRoot) return [];
    var out = [];
    var wraps = formRoot.querySelectorAll("." + FIELD_WRAPPER_CLASS);
    for (var i = 0; i < wraps.length; i++) {
      var wrap = wraps[i];
      if (!hasNativeRequiredMark(wrap)) continue;
      if (!isElementVisible(wrap)) continue;
      if (fieldWrapperAnswered(wrap)) continue;
      out.push(wrap);
    }
    return out;
  }
  function nudgeNativeValidation(wrap) {
    var control = wrap.querySelector('input[type="tel"]') || wrap.querySelector("input[name]:not([type=hidden]), select[name], textarea[name]");
    if (!control || control.disabled) return;
    try {
      control.dispatchEvent(new FocusEvent("blur", {
        bubbles: false
      }));
      control.dispatchEvent(new FocusEvent("focusout", {
        bubbles: true
      }));
    } catch (err) {
      /* A browser without the FocusEvent constructor simply keeps the old
         behaviour of HubSpot's message arriving on the next submit. */
    }
  }
  /* Hiding an error list takes a class, not just an inline style.

     The page header carries, to keep the two single-checkbox lists out of the
     two-column grid the other checkbox fields use:

       .hs_join_no_program_waitlist ul.inputs-list,
       .hs_tos_privacy_consent ul.inputs-list { display: block !important; }

     An error list inside the consent field is a ul.inputs-list too, so that
     !important beat every `style.display = "none"` written here. The standby
     message under the terms tick could therefore never be stood down: it sat
     beside HubSpot's own copy of the same sentence on a blocked submit, and
     stayed on its own after the box was ticked, with the code reading it as
     hidden the whole time (Amrit, 4 Sep 2026).

     Every error list this file shows or hides goes through the pair below, so
     a page rule on one field can never again strand a message on screen. */
  var ERROR_HIDDEN_CLASS = "contour-error-hidden";
  function injectErrorVisibilityStyles() {
    if (document.getElementById("contour-error-visibility-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-error-visibility-styles";
    // Two class names and a tag against the page rule's one class and one tag,
    // so this wins on specificity where both sides are !important.
    style.textContent = ".hs-form ul.hs-error-msgs." + ERROR_HIDDEN_CLASS + ", .hs-form ." + ERROR_HIDDEN_CLASS + " { display: none !important; }";
    document.head.appendChild(style);
  }
  function hideErrorList(list) {
    if (!list) return;
    list.style.display = "none";
    if (list.classList) list.classList.add(ERROR_HIDDEN_CLASS);
  }
  function showErrorList(list) {
    if (!list) return;
    list.style.removeProperty("display");
    if (list.classList) list.classList.remove(ERROR_HIDDEN_CLASS);
  }
  var NATIVE_FALLBACK_CLASS = "contour-required-fallback";
  // HubSpot draws its own message from a blur handler for most field types,
  // but not for the consent checkbox, which it only validates during a submit
  // it now never gets to run. Anything still unmarked shortly after the nudge
  // gets our message instead, so a field named in the summary is never left
  // looking fine on the form itself.
  function ensureNativeRequiredFallback(wrap) {
    var hubspotSpoke = Array.prototype.some.call(wrap.querySelectorAll(".hs-error-msgs"), function (el) {
      return el.style.display !== "none" && !el.classList.contains(NATIVE_FALLBACK_CLASS);
    });
    var own = wrap.querySelector("." + NATIVE_FALLBACK_CLASS);
    if (hubspotSpoke) {
      if (own) hideErrorList(own);
      return;
    }
    if (!own) {
      own = document.createElement("ul");
      own.className = "no-list hs-error-msgs inputs-list " + NATIVE_FALLBACK_CLASS;
      own.setAttribute("role", "alert");
      var item = document.createElement("li");
      var label = document.createElement("label");
      label.className = "hs-error-msg hs-main-font-element";
      label.textContent = "Please complete this required field.";
      item.appendChild(label);
      own.appendChild(item);
      wrap.appendChild(own);
    }
    showErrorList(own);
  }
  // At most one message per field, and never the same sentence twice.
  //
  // The standby message above is written when HubSpot has said nothing shortly
  // after the nudge — but HubSpot renders its own required message on a *real*
  // blur, which a synthetic one does not reproduce on a text input. So a
  // student who submits, then tabs through the fields they missed, collects
  // HubSpot's message underneath ours, word for word.
  //
  // Reconciling on a timer could never close that: the second message arrives
  // whenever the person happens to touch the field. This runs instead from the
  // observer already watching the form, so HubSpot inserting a message is
  // itself what retires ours.
  function dedupeFieldErrors() {
    if (!formRoot) return;
    Array.prototype.forEach.call(formRoot.querySelectorAll("." + FIELD_WRAPPER_CLASS), function (wrap) {
      var visible = [];
      Array.prototype.forEach.call(wrap.querySelectorAll(".hs-error-msgs"), function (list) {
        if (list.style.display !== "none") visible.push(list);
      });
      if (visible.length < 2) return;
      var real = visible.filter(function (list) {
        return !list.classList.contains(NATIVE_FALLBACK_CLASS);
      });
      // The standby only ever existed to cover for a message that never came.
      // Anything else on the field makes it redundant, whatever it says.
      if (real.length > 0) {
        visible.forEach(function (list) {
          if (list.classList.contains(NATIVE_FALLBACK_CLASS)) hideErrorList(list);
        });
      }
      // Beyond that, only collapse messages that read identically — two checks
      // with genuinely different things to say must both be allowed to speak.
      var seen = {};
      (real.length > 0 ? real : visible).forEach(function (list) {
        var text = (list.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
        if (!text) return;
        if (seen[text]) {
          hideErrorList(list);
          return;
        }
        seen[text] = true;
      });
    });
  }
  function clearAnsweredRequiredFallbacks() {
    if (!formRoot) return;
    Array.prototype.forEach.call(formRoot.querySelectorAll("." + NATIVE_FALLBACK_CLASS), function (el) {
      var wrap = el.closest("." + FIELD_WRAPPER_CLASS);
      if (wrap && fieldWrapperAnswered(wrap)) hideErrorList(el);
    });
  }
  function documentOrder(a, b) {
    return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  }
  function runSubmitGate(e) {
    hideFormErrorSummary();
    // Recomputed here as well as on every pass: this is the value that
    // actually leaves with the submission, and it must match the answers as
    // they stand at this moment.
    updateCanAddMoreSubjects();
    // Before any validator looks: the phone values are recomposed from the
    // visible boxes and trimmed, so both the checks below and the submission
    // itself see the settled value, never HubSpot's mid-session reseeding.
    normalizePhoneValuesForSubmit();
    // Same round, same reason: HubSpot will not pass a required field it can
    // still see in its own definition, so a school question that was never
    // asked has to leave with a value.
    fillUnaskedSchoolForSubmit();
    // Enter in a text box reaches the gate before progressive disclosure has
    // opened every section. Nobody should be told to fix a field they cannot
    // see, so any submit attempt opens the whole form first.
    //
    // Step mode keeps its locks instead. Everything the form has not asked yet
    // is already visible as a pending card, so there is nothing hidden to
    // reveal — and taking the locks off turned a submit on an empty form into
    // thirteen red fields, most of them questions nobody had been asked. It
    // reports what the visitor can act on now, and marks the cards holding it.
    if (!stepModeEnabled()) revealAllSections();
    var failures = [];
    for (var i = 0; i < submitValidators.length; i++) {
      var valid = true;
      try {
        valid = submitValidators[i].isValid();
      } catch (err) {
        // A check that throws must not be able to wedge the form shut.
        valid = true;
      }
      if (!valid) failures.push(submitValidators[i]);
    }
    var native = nativeRequiredFailures();
    if (failures.length === 0 && native.length === 0) {
      markSubmitBusy(true);
      // The answers are on their way, so the draft has done its job. Not
      // locked: if HubSpot rejects the post the values are still in the DOM
      // and the next edit starts a fresh draft.
      clearDraft();
      return;
    }
    e.preventDefault();
    e.stopImmediatePropagation();
    // The decision to block used the unfiltered lists — an unreachable field
    // still stops the form. Only the reporting narrows.
    if (stepModeEnabled()) {
      failures = failures.filter(function (validator) {
        var wrap = null;
        try {
          wrap = validator.anchor();
        } catch (err) { }
        return stepSectionReportable(wrap);
      });
      native = native.filter(stepSectionReportable);
    }
    var flagged = [];
    failures.forEach(function (validator) {
      try {
        validator.showError();
      } catch (err) { }
      var wrap = null;
      try {
        wrap = validator.anchor();
      } catch (err) { }
      if (wrap && flagged.indexOf(wrap) === -1) flagged.push(wrap);
    });
    native.forEach(function (wrap) {
      // Skip anything one of our own checks has already spoken for, so a
      // single field never collects two messages.
      if (flagged.indexOf(wrap) !== -1) return;
      nudgeNativeValidation(wrap);
      reportFieldError(wrap, focusTargetIn(wrap));
      flagged.push(wrap);
    });
    if (stepModeEnabled()) {
      submitAttempted = true;
      lastStepReportKey = null;
      flagStepSections(flagged);
    }
    showFormErrorSummary(flagged);
    // HubSpot renders a nudged message on its own schedule. Two passes: the
    // first fills in anything it declined to mark, the second stands our
    // message down again if it turned out to be merely slow.
    [160, 650].forEach(function (delay) {
      setTimeout(function () {
        native.forEach(ensureNativeRequiredFallback);
        dedupeFieldErrors();
        syncFieldErrorAria();
      }, delay);
    });
  }
  /* =========================================================
     ERROR SUMMARY — the blocked fields, as links
     -----------------------------------------------------------
     Replaces HubSpot's "Please complete all required fields." for the rounds
     we block, which is now most of them. On a form this long, naming the
     fields and letting the student jump straight to one is the difference
     between the summary being decoration and being the fastest way through.
     ========================================================= */
  var ERROR_SUMMARY_ID = "contour-error-summary";
  // Read off the live label wherever possible, so the guardian relabelling is
  // picked up for free. Only the fields whose label is hidden or unhelpful
  // need naming here.
  var FIELD_SUMMARY_NAMES = {
    web_form__interested_subject: "Interested Subjects",
    tos_privacy_consent: "Terms of Service and Privacy Policy",
    join_no_program_waitlist: "Programs waitlist"
  };
  function fieldSummaryLabel(wrap) {
    var named = wrap ? wrap.querySelector("[name]") : null;
    if (named && FIELD_SUMMARY_NAMES[named.name]) return FIELD_SUMMARY_NAMES[named.name];
    var label = wrap ? wrap.querySelector("label") : null;
    var text = label ? label.textContent.replace(/\s+/g, " ").trim() : "";
    text = text.replace(/\s*\*\s*$/, "").trim();
    if (!text) return "This field";
    return text.length > 52 ? text.slice(0, 49).replace(/\s+\S*$/, "") + "…" : text;
  }
  function showFormErrorSummary(wraps) {
    if (!formRoot || !wraps || wraps.length === 0) return;
    var ordered = wraps.slice().sort(documentOrder);
    var box = document.getElementById(ERROR_SUMMARY_ID);
    if (!box) {
      box = document.createElement("div");
      box.id = ERROR_SUMMARY_ID;
      box.className = "contour-error-rollup contour-error-rollup--list";
      box.setAttribute("role", "alert");
      // Pinned to the closing section so progressive disclosure keeps it with
      // the submit button rather than stranding it in a collapsed group.
      box.setAttribute("data-contour-section", "finish");
      var submitWrap = formRoot.querySelector(".hs_submit");
      if (submitWrap && submitWrap.parentNode) submitWrap.parentNode.insertBefore(box, submitWrap); else formRoot.appendChild(box);
    }
    box.innerHTML = "";
    var body = document.createElement("div");
    body.className = "contour-error-summary__body";
    var title = document.createElement("p");
    title.className = "contour-error-summary__title";
    title.textContent = ordered.length === 1 ? "One field needs your attention before you can submit" : ordered.length + " fields need your attention before you can submit";
    body.appendChild(title);
    var list = document.createElement("ul");
    list.className = "contour-error-summary__list";
    ordered.forEach(function (wrap) {
      var item = document.createElement("li");
      // A button, not an anchor: it must never navigate, and Enter and Space
      // both have to work for a keyboard user reading the summary.
      var link = document.createElement("button");
      link.type = "button";
      link.className = "contour-error-summary__link";
      link.textContent = fieldSummaryLabel(wrap);
      link.addEventListener("click", function () {
        // A field on the hidden person tab or in a collapsed card must be
        // brought forward before there is anything to scroll to.
        revealPersonTabForWrap(wrap);
        expandSectionBoxForWrap(wrap);
        reportFieldError(wrap, focusTargetIn(wrap));
      });
      item.appendChild(link);
      list.appendChild(item);
    });
    body.appendChild(list);
    box.appendChild(body);
    box.style.removeProperty("display");
    updatePersonTabErrorState(ordered);
    playReveal(box);
  }
  function hideFormErrorSummary() {
    var box = document.getElementById(ERROR_SUMMARY_ID);
    if (box) box.style.display = "none";
    clearPersonTabErrorState();
  }
  /* =========================================================
     SUBMIT BUTTON BUSY STATE
     -----------------------------------------------------------
     HubSpot leaves the button untouched while it posts, so a slow network
     reads as a dead button and invites a second click. Pointer events are
     dropped rather than the button disabled: the submit is already in flight
     through HubSpot's own handler, and disabling a control mid-dispatch is a
     good way to find out which browsers cancel it.
     ========================================================= */
  var submitBusyTimer = null;
  function submitButtonEl() {
    return formRoot ? formRoot.querySelector('input[type="submit"], button[type="submit"]') : null;
  }
  function markSubmitBusy(busy) {
    var btn = submitButtonEl();
    if (!btn) return;
    if (busy) {
      if (btn.getAttribute("data-contour-busy") === "1") return;
      btn.setAttribute("data-contour-busy", "1");
      btn.setAttribute("data-contour-label", btn.tagName === "INPUT" ? btn.value : btn.textContent);
      if (btn.tagName === "INPUT") btn.value = "Submitting…"; else btn.textContent = "Submitting…";
      btn.classList.add("contour-submit--busy");
      btn.setAttribute("aria-busy", "true");
      // A busy state that never lifts is worse than none, so it always expires
      // even if HubSpot neither submits nor reports back.
      if (submitBusyTimer) clearTimeout(submitBusyTimer);
      submitBusyTimer = setTimeout(function () {
        markSubmitBusy(false);
      }, 12000);
      return;
    }
    if (submitBusyTimer) clearTimeout(submitBusyTimer);
    submitBusyTimer = null;
    if (btn.getAttribute("data-contour-busy") !== "1") return;
    btn.removeAttribute("data-contour-busy");
    var label = btn.getAttribute("data-contour-label") || "Submit";
    if (btn.tagName === "INPUT") btn.value = label; else btn.textContent = label;
    btn.classList.remove("contour-submit--busy");
    btn.removeAttribute("aria-busy");
  }
  /* =========================================================
     MOTION
     -----------------------------------------------------------
     One vocabulary for everything that moves: 420ms for a section or a field
     arriving, 200ms for a message, 160ms for a control responding to the
     pointer, all on the same ease. Nothing travels more than about 10px.

     playReveal() is the single entry point. It strips its own class on the
     way out, because an element left mid-animation carries an opacity of its
     own, which would fight anything that later tries to hide it.
     ========================================================= */
  var REVEAL_CLASS = "contour-reveal";
  var REVEAL_EASE = "cubic-bezier(.22,.61,.36,1)";
  function playReveal(el, delayMs) {
    if (!el || !el.classList || prefersReducedMotion()) return;
    var delay = delayMs || 0;
    el.classList.remove(REVEAL_CLASS);
    // Reading layout between the remove and the add is what lets the same
    // animation replay on an element that has already been revealed once.
    void el.offsetWidth;
    if (delay) el.style.setProperty("animation-delay", delay + "ms");
    el.classList.add(REVEAL_CLASS);
    var settle = function () {
      el.classList.remove(REVEAL_CLASS);
      el.style.removeProperty("animation-delay");
      el.removeEventListener("animationend", settle);
    };
    el.addEventListener("animationend", settle);
    // animationend never fires on a node hidden mid-flight, so the class comes
    // off on a timer regardless.
    setTimeout(settle, 1200 + delay);
  }
  function injectMotionStyles() {
    if (document.getElementById("contour-motion-styles")) return;
    var notBox = ':not([type="checkbox"]):not([type="radio"]):not([type="file"])';
    var style = document.createElement("style");
    style.id = "contour-motion-styles";
    style.textContent = "" +
      // --- motion primitives -------------------------------------------------
      "@keyframes contour-reveal-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }" + "@keyframes contour-form-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }" + "@keyframes contour-error-in { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: none; } }" + "@keyframes contour-badge-in { from { opacity: 0; transform: scale(0.4); } 70% { transform: scale(1.12); } to { opacity: 1; transform: scale(1); } }" +
      "@media (prefers-reduced-motion: no-preference) {" + "  .contour-reveal { animation: contour-reveal-in 420ms " + REVEAL_EASE + " both; }" + "  .contour-form-enter { animation: contour-form-in 380ms " + REVEAL_EASE + " both; }" + "  .hs-form .hs-error-msgs:not(.contour-error-rollup) { animation: contour-error-in 200ms ease-out both; }" + "}" +
      // --- controls responding to the pointer and the keyboard ---------------
      // The page header styles fields with a three-:not() selector, which
      // outranks a plain class, so every contested property repeats the trio.
      ".hs-form .hs-input" + notBox + " { transition: border-color .16s ease, box-shadow .16s ease, background-color .16s ease !important; }" + ".hs-form .hs-input" + notBox + ":hover:not(:disabled) { border-color: rgba(12, 49, 102, 0.34) !important; }" +
      // :focus-visible rather than :focus, so the ring is there for a keyboard
      // and absent for a mouse click.
      ".hs-form .hs-input" + notBox + ":focus-visible { outline: none !important; border-color: #0540F2 !important; box-shadow: 0 0 0 3px rgba(5, 64, 242, 0.18) !important; }" + ".hs-form .hs-input" + notBox + ":focus:not(:focus-visible) { outline: none !important; box-shadow: none !important; }" + ".hs-form .hs-input.invalid" + notBox + ", .hs-form .hs-input.error" + notBox + " { border-color: #c8102e !important; box-shadow: 0 0 0 3px rgba(200, 16, 46, 0.10) !important; }" + ".hs-form select:disabled, .hs-form input:disabled { transition: opacity .16s ease, background-color .16s ease; }" +
      // Selectable cards: the tick is animated above, the surface eases here.
      ".hs-form .hs-form-checkbox-display, .hs-form .hs-form-radio-display, .hs-form .contour-program-card { transition: background-color .16s ease, border-color .16s ease, box-shadow .16s ease, transform .16s ease; }" + ".hs-form .hs-form-checkbox-display:active, .hs-form .hs-form-radio-display:active { transform: scale(0.985); }" + ".hs-form .hs-button:active { transform: translateY(0) scale(0.99); }" +
      // --- submit button busy state ------------------------------------------
      ".hs-form .hs-button.contour-submit--busy { pointer-events: none; opacity: 0.7; }" + '.hs-form .hs-button.contour-submit--busy::before { content: ""; width: 14px; height: 14px; border-radius: 50%; border: 2px solid rgba(12, 49, 102, 0.3); border-top-color: #0C3166; animation: contour-spin 0.7s linear infinite; }' +
      // --- section headers ----------------------------------------------------
      // Widths are stated because the Guardian flow puts this header inside
      // HubSpot's dependent-field container, which lays its children out in
      // columns — without them the heading sits beside the first field.
      // The title sits on the right as a pill, with the rule line filling the
      // space to its left — the line IS the section divider, so the header
      // carries no border of its own and the hr dividers below stand down
      // whenever headers are on (Amrit, 21 Aug 2026).
      ".hs-form .contour-section-header { display: flex; align-items: center; justify-content: flex-end; gap: 14px; box-sizing: border-box; width: 100%; flex: 0 0 100%; grid-column: 1 / -1; margin: 34px 0 20px; }" + ".hs-form .contour-section-header:first-child { margin-top: 0; }" + '.hs-form .contour-section-header::before { content: ""; flex: 1 1 auto; height: 1px; background: linear-gradient(90deg, rgba(12, 49, 102, 0), rgba(12, 49, 102, 0.18)); }' + ".hs-form .contour-section-header__title { flex: 0 0 auto; font-weight: " + headerFontWeight(700, 600) + "; " + headerCapsCss(12, "0.10em") + " color: #0C3166; padding: 6px 14px; border: 1px solid rgba(12, 49, 102, 0.16); border-radius: 999px; background: #FFFFFF; }" +
      // The three rules predate the headers and would double up with them.
      ".hs-form.contour-section-headers-on hr.contour-section-divider { display: none !important; }" +
      // --- helper note under a field that is waiting on an earlier answer -----
      ".hs-form .contour-disabled-hint { margin-top: 6px; font-size: 12.5px; line-height: 1.4; color: #6b7280; }" +
      // --- error summary ------------------------------------------------------
      // The summary stands between the last card and the submit button as a
      // block of its own, so it needs the gap under it that the cards give
      // themselves.
      "#" + ERROR_SUMMARY_ID + " { margin-bottom: 20px !important; }" + ".hs-form .contour-error-rollup--list { align-items: flex-start; }" + ".hs-form .contour-error-rollup--list::before { margin-top: 1px; }" + ".hs-form .contour-error-summary__body { flex: 1 1 auto; min-width: 0; }" + ".hs-form .contour-error-summary__title { margin: 0 0 9px !important; padding: 0 !important; font-size: 0.95rem !important; font-weight: 700 !important; line-height: 1.35 !important; color: #8A0C22 !important; }" + ".hs-form .contour-error-summary__list { display: flex; flex-wrap: wrap; gap: 7px 8px; margin: 0 !important; padding: 0 !important; list-style: none; }" + ".hs-form .contour-error-summary__list li { width: auto !important; flex: 0 0 auto !important; margin: 0 !important; padding: 0 !important; }" + ".hs-form .contour-error-summary__link { display: inline-block; appearance: none; -webkit-appearance: none; border: 1px solid rgba(200, 16, 46, 0.30); border-radius: 999px; background: #FFFFFF; color: #8A0C22; padding: 5px 12px; font: inherit; font-size: 12.5px; font-weight: 600; line-height: 1.3; cursor: pointer; transition: background-color .15s ease, border-color .15s ease, color .15s ease; }" + ".hs-form .contour-error-summary__link:hover { background: #c8102e; border-color: #c8102e; color: #FFFFFF; }" + ".hs-form .contour-error-summary__link:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(200, 16, 46, 0.25); }";
    document.head.appendChild(style);
  }
  /* =========================================================
     PROGRESSIVE SECTIONS
     -----------------------------------------------------------
     The form is long enough that opening it in full reads as a wall. It is
     disclosed a section at a time instead: answer everything required in the
     section you are on and the next one arrives (Amrit, 20 Aug 2026).

     Three rules keep it from becoming a cage:
       - a section that has opened never closes again, so clearing a field
         can never take the submit button away mid-form;
       - a section with nothing visible in it is skipped rather than treated
         as unanswered, which is what makes the Guardian-only student block,
         the conditional campus field and the internal-only questions behave;
       - any submit attempt opens everything, so nobody is ever told to fix a
         field they cannot see.

     Nodes are never moved. Each top-level child of the form is assigned to a
     section on the fly from the field names inside it, so a HubSpot re-render
     or a dependent group appearing mid-flow lands in the right place with no
     bookkeeping to go stale.
     ========================================================= */
  var SECTION_HEADER_CLASS = "contour-section-header";
  var SECTION_DEFS = [{
    // One section from "Are you a" down through both people's fields — the
    // Student rows live inside the contact-type dependent group anyway, so
    // splitting them made the first card impossible to draw (Amrit, 22 Aug).
    id: "contact",
    title: "Contact Information",
    fields: ["web_form_contact_type", "student_first_name", "student_last_name", "student_email", "student_phone_number", "firstname", "lastname", "email_2", "phone", "guardian_s_first_name", "guardian_s_last_name", "guardian_email", "guardian_phone"]
  }, {
    id: "study",
    title: "Academic Details",
    fields: ["state_territory_country", "state", "country_dropdown", "which_year_are_you_interested_in_tutoring_for_", "year_level", "school_text", "school_code", "acara_id", "lms_school_id"]
  }, {
    id: "programs",
    title: "Programs and Subjects",
    fields: ["program_interest", "join_no_program_waitlist", "web_form__interested_subject"]
  }, {
    id: "campus",
    title: "Preferred Campuses",
    fields: ["web_form__preferred_campuses"]
  }, {
    id: "finish",
    title: "Final Details",
    fields: ["referral", "referral_code_entered", "how_did_they_contact_us", "signed_up_by", "tos_privacy_consent"]
  }];
  var SECTION_INDEX_BY_FIELD = {};
  SECTION_DEFS.forEach(function (def, index) {
    def.fields.forEach(function (name) {
      SECTION_INDEX_BY_FIELD[name] = index;
    });
  });
  var revealedSections = {};
  var sectionsReady = false;
  var sectionEvalQueued = false;
  function sectionIndexById(id) {
    for (var i = 0; i < SECTION_DEFS.length; i++) {
      if (SECTION_DEFS[i].id === id) return i;
    }
    return -1;
  }
  // Every section a node has a field for. An empty list means it carries no
  // field of its own — a divider, an injected explainer, the subject summary —
  // and inherits whichever section it was rendered into.
  function sectionIndicesIn(node) {
    if (node.getAttribute) {
      var pinned = node.getAttribute("data-contour-section");
      if (pinned) {
        var index = sectionIndexById(pinned);
        return index === -1 ? [] : [index];
      }
    }
    if (node.classList && node.classList.contains("hs_submit")) return [SECTION_DEFS.length - 1];
    if (!node.querySelectorAll) return [];
    var found = [];
    var named = node.querySelectorAll("[name]");
    for (var i = 0; i < named.length; i++) {
      var at = SECTION_INDEX_BY_FIELD[named[i].name];
      if (at === undefined || found.indexOf(at) !== -1) continue;
      found.push(at);
    }
    return found.sort(function (a, b) {
      return a - b;
    });
  }
  // HubSpot renders the Contact Type dependent group *inside* the contact type
  // field's own fieldset, so on the Guardian flow one top-level child holds
  // both "Are you a" and the four Student Information fields. Descend until
  // every node belongs to exactly one section rather than trying to place a
  // node that straddles two.
  function collectSectionNodes(parent, groups, state) {
    Array.prototype.forEach.call(parent.children, function (node) {
      if (node.classList && node.classList.contains(SECTION_HEADER_CLASS)) return;
      // The intake-year gate is the form's opening question and belongs to no
      // section: left in the walk it would be filed under Contact Information
      // and adopted into that card.
      if (node.classList && node.classList.contains(INTAKE_GATE_CLASS)) return;
      var indices = sectionIndicesIn(node);
      var splittable = node.children && node.children.length > 0 && !(node.classList && node.classList.contains(FIELD_WRAPPER_CLASS));
      if (indices.length > 1 && splittable) {
        collectSectionNodes(node, groups, state);
        return;
      }
      var index = indices.length > 0 ? indices[0] : -1;
      if (index === -1) index = state.current; else state.current = index;
      groups[index].push(node);
    });
  }
  function sectionGroups() {
    var groups = SECTION_DEFS.map(function () {
      return [];
    });
    collectSectionNodes(formRoot, groups, {
      current: 0
    });
    return groups;
  }
  // A field counts as required when its asterisk is on screen. Native marks
  // carry no inline display; the ones this file injects are toggled as the
  // field becomes relevant, so reading the mark covers both.
  function fieldIsRequired(wrap) {
    var marks = wrap.querySelectorAll("label .hs-form-required");
    for (var i = 0; i < marks.length; i++) {
      if (marks[i].style.display !== "none") return true;
    }
    return false;
  }
  function groupFieldWraps(nodes) {
    var entries = [];
    nodes.forEach(function (node) {
      if (!node.querySelectorAll) return;
      if (node.classList && node.classList.contains(FIELD_WRAPPER_CLASS)) entries.push({
        wrap: node,
        section: node
      });
      Array.prototype.forEach.call(node.querySelectorAll("." + FIELD_WRAPPER_CLASS), function (wrap) {
        entries.push({
          wrap: wrap,
          section: node
        });
      });
    });
    return entries;
  }
  // Deliberately not isElementVisible(): a closed section is display:none on
  // its top-level node, so reading that back would make the section look empty
  // the moment it closed — and an empty section is one this code re-opens.
  // The walk therefore stops at the section rather than going to the document.
  function fieldVisibleInSection(entry) {
    for (var node = entry.wrap; node && node !== entry.section; node = node.parentElement) {
      if (node.hidden) return false;
      // A node this code collapsed reports the display it had beforehand, so
      // a closed section never reads as an empty one — which is what would
      // re-open it on the next pass.
      if (node.getAttribute && node.getAttribute(SECTION_HIDDEN_ATTR) === "1") {
        if ((node.getAttribute(SECTION_PREV_DISPLAY_ATTR) || "") === "none") return false;
        continue;
      }
      if (node.style && node.style.display === "none") return false;
    }
    return true;
  }
  function groupHasVisibleField(nodes) {
    var entries = groupFieldWraps(nodes);
    for (var i = 0; i < entries.length; i++) {
      if (fieldVisibleInSection(entries[i])) return true;
    }
    return false;
  }
  function groupHasVisibleError(nodes) {
    var entries = groupFieldWraps(nodes);
    for (var i = 0; i < entries.length; i++) {
      if (!fieldVisibleInSection(entries[i])) continue;
      if (fieldWrapperInvalid(entries[i].wrap)) return true;
    }
    return false;
  }
  function groupComplete(nodes) {
    var entries = groupFieldWraps(nodes);
    for (var i = 0; i < entries.length; i++) {
      if (!fieldVisibleInSection(entries[i])) continue;
      // Ahead of the required check: an optional field holding a rejected
      // answer still stops the section — wrong beats missing.
      if (fieldWrapperInvalid(entries[i].wrap)) return false;
      if (!fieldIsRequired(entries[i].wrap)) continue;
      if (!fieldWrapperAnswered(entries[i].wrap)) return false;
    }
    return true;
  }
  function sectionTitle(def) {
    // The person-tabs band inside the card carries the Student/Guardian
    // split; the card header stays constant.
    return headerLabel(def.title);
  }
  function ensureSectionHeader(def, firstNode) {
    var title = featureEnabled("sectionHeaders") ? sectionTitle(def) : null;
    var existing = formRoot.querySelector('[data-contour-section-header="' + def.id + '"]');
    if (!title || !firstNode || !firstNode.parentNode) {
      if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
      return null;
    }
    if (!existing) {
      existing = document.createElement("div");
      existing.className = SECTION_HEADER_CLASS;
      existing.setAttribute("data-contour-section-header", def.id);
      var label = document.createElement("span");
      label.className = SECTION_HEADER_CLASS + "__title";
      existing.appendChild(label);
    }
    if (existing.firstChild.textContent !== title) existing.firstChild.textContent = title;
    // Re-seated rather than left where it was: HubSpot inserting a dependent
    // group can land fields above a header that used to sit on top of them.
    if (existing.nextSibling !== firstNode) firstNode.parentNode.insertBefore(existing, firstNode);
    return existing;
  }
  // Only ever unwinds a display this code set. HubSpot ships its own hidden
  // nodes at the end of the form — the tracking iframe carries an inline
  // display:none — and blanket-clearing display on a section's members put
  // an empty bordered box under the submit button.
  var SECTION_HIDDEN_ATTR = "data-contour-section-hidden";
  var SECTION_PREV_DISPLAY_ATTR = "data-contour-prev-display";
  function setNodeSectionHidden(node, hidden) {
    if (!node || !node.style) return;
    if (hidden) {
      if (node.getAttribute(SECTION_HIDDEN_ATTR) === "1") return;
      node.setAttribute(SECTION_HIDDEN_ATTR, "1");
      node.setAttribute(SECTION_PREV_DISPLAY_ATTR, node.style.display || "");
      node.style.display = "none";
      return;
    }
    if (node.getAttribute(SECTION_HIDDEN_ATTR) !== "1") return;
    var previous = node.getAttribute(SECTION_PREV_DISPLAY_ATTR) || "";
    if (previous) node.style.display = previous; else node.style.removeProperty("display");
    node.removeAttribute(SECTION_HIDDEN_ATTR);
    node.removeAttribute(SECTION_PREV_DISPLAY_ATTR);
  }
  function firstVisibleNode(nodes) {
    for (var i = 0; i < nodes.length; i++) {
      if (groupHasVisibleField([nodes[i]])) return nodes[i];
    }
    return nodes[0] || null;
  }
  function evaluateSections(options) {
    if (!sectionsReady || !formRoot) return;
    var initial = !!(options && options.initial);
    var groups = sectionGroups();
    // Moving nodes into their cards stales the groups just computed.
    if (adoptSectionBoxNodes(groups)) groups = sectionGroups();
    var open = true;
    var revealedNow = [];
    SECTION_DEFS.forEach(function (def, index) {
      var nodes = groups[index];
      var wasRevealed = !!revealedSections[def.id];
      var empty = !groupHasVisibleField(nodes);
      // An empty section is transparent: it neither shows a header nor holds
      // the rest of the form shut behind it.
      var show = !empty && (open || wasRevealed);
      if (empty) {
        nodes.forEach(function (node) {
          setNodeSectionHidden(node, false);
        });
        ensureSectionHeader({
          id: def.id,
          title: null
        }, null);
      } else if (show) {
        var header = ensureSectionHeader(def, firstVisibleNode(nodes));
        nodes.forEach(function (node) {
          setNodeSectionHidden(node, false);
        });
        if (header) header.style.removeProperty("display");
        if (!wasRevealed) {
          revealedSections[def.id] = true;
          revealedNow.push({
            header: header,
            nodes: nodes
          });
        }
      } else {
        ensureSectionHeader({
          id: def.id,
          title: null
        }, null);
        nodes.forEach(function (node) {
          setNodeSectionHidden(node, true);
        });
      }
      if (!empty && !groupComplete(nodes)) open = false;
    });
    updateSectionBoxStates(groups);
    updateStudentSegmentCascade();
    // The intake card folds when Academic Details unlocks, which this pass
    // has just decided.
    syncIntakeYearGate();
    if (initial || revealedNow.length === 0) return;
    revealedNow.forEach(function (entry, i) {
      // Several sections open at once only on a prefilled return, where a
      // short cascade reads as the form filling itself in.
      var delay = i * 90;
      if (entry.header) playReveal(entry.header, delay);
      entry.nodes.forEach(function (node) {
        playReveal(node, delay);
      });
    });
  }
  // pinOpen keeps the cards open against the automatic rule, for the one case
  // where the whole form arrives at once: a pre-fill link. The visitor did not
  // fill those sections, so collapsing them on arrival hides answers they have
  // never seen and asks them to trust a summary line. They stay open until the
  // visitor folds one, and that choice is then remembered (Amrit, 23 Aug).
  function revealAllSections(options) {
    if (!sectionsReady) return;
    var pinOpen = !!(options && options.pinOpen);
    var stepOpenId = options && options.stepOpenId;
    if (stepModeEnabled() && stepOpenId && SECTION_BOX_IDS[stepOpenId]) stepPinnedId = stepOpenId;
    SECTION_DEFS.forEach(function (def) {
      revealedSections[def.id] = true;
      if (stepModeEnabled()) return;
      if (!pinOpen || !SECTION_BOX_IDS[def.id]) return;
      if (sectionBoxManualCollapsed[def.id]) return;
      sectionBoxManualOpen[def.id] = true;
    });
    // Anything asking for the whole form (submit attempt, staff mode,
    // prefill) needs the collapsed cards open too, student segment and
    // submit button included — an Enter-key submit attempt must never end
    // with the form open but its button missing.
    studentSegmentRevealed = true;
    submitRevealed = true;
    expandAllSectionBoxes(pinOpen);
    evaluateSections({
      initial: true
    });
  }
  function scheduleSectionEval() {
    if (sectionEvalQueued) return;
    sectionEvalQueued = true;
    setTimeout(function () {
      sectionEvalQueued = false;
      evaluateSections();
      labelPhoneCountryOptions();
      enhancePhoneBoxes();
      clearAnsweredRequiredFallbacks();
      dedupeFieldErrors();
      syncFieldErrorAria();
    }, 0);
  }
  function startSections() {
    if (sectionsReady || !formRoot) return;
    sectionsReady = true;
    if (featureEnabled("sectionHeaders")) formRoot.classList.add("contour-section-headers-on");
    // Staff take signups over the phone out of order, so they get the lot —
    // as does everyone when disclosure is switched off, since a section marked
    // revealed is one this code will not close. The listeners below stay bound
    // either way: they also drive the aria wiring and the fallback messages.
    if (!featureEnabled("progressiveSections") || isInternalMode()) {
      SECTION_DEFS.forEach(function (def) {
        revealedSections[def.id] = true;
      });
    } else {
      formRoot.classList.add("contour-sections-on");
    }
    formRoot.addEventListener("change", function (e) {
      // isTrusted: every prefill in this file dispatches its own events, and
      // those must not count as the visitor having started.
      // Answering is the visitor moving on from choosing where to be, so the
      // pin stands down and the ordinary rules take the card from here.
      if (e.isTrusted) stepInteracted = stepUserActed = true, stepPinnedId = null;
      noteSectionInteraction(e.target);
      scheduleSectionEval();
    });
    formRoot.addEventListener("input", function (e) {
      if (e.isTrusted) stepInteracted = stepUserActed = true, stepPinnedId = null;
      noteSectionInteraction(e.target);
      scheduleSectionEval();
    });
    /* Enter in a text box is "implicit submission" — the browser submits the
       form, and half-filled that meant the gate, an error walk, and the next
       card lighting up while someone was still typing a school name. In step
       mode Enter now reads as "done with this answer": the field is blurred
       and the ordinary hand-over decides — a finished card advances, an
       unfinished one shows what is wrong and stays. Once every card is
       complete Enter is a real submit again. The school picker's Enter (a
       highlighted suggestion) has already preventDefaulted by the time this
       runs, so a pick is never stolen (Angad, 24 Aug 2026). */
    formRoot.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" || e.defaultPrevented) return;
      if (!stepModeEnabled()) return;
      var t = e.target;
      if (!t || t.tagName !== "INPUT" && t.tagName !== "SELECT") return;
      var type = (t.type || "").toLowerCase();
      if (type === "submit" || type === "button") return;
      if (stepFormReady()) return;
      e.preventDefault();
      // Enter is the visitor saying they are done here — it outranks the
      // holds that keep a card open while they might still be in it.
      attentionSectionId = null;
      attentionAt = Date.now();
      try {
        t.blur();
      } catch (err) { }
    });
    // Tabbing or being focused into a collapsed card (error links, drafts)
    // opens it — nobody should be typing into a folded box.
    formRoot.addEventListener("focusin", function (e) {
      noteSectionInteraction(e.target);
      // Focus no longer feeds the attention window: with auto-collapse gone
      // attention only holds the hand-over out of a click's way, and focus is
      // the wrong signal for that — the phone widget restores focus to its
      // proxy on every HubSpot re-render, which kept the window open forever
      // and the next section shut (Amrit, 1 Sep 2026). Presses feed it.
      expandSectionBoxForWrap(e.target);
    });
    // On the document, not the form: a click that lands outside every card is
    // what releases the open one, and that click is often not on the form at
    // all. Capture, so nothing downstream can stop it being seen.
    //
    // Read on the way down, acted on the way out. The press has to be read
    // before it can move focus, but a card folding between press and release
    // would shift the page under the pointer and land the click somewhere the
    // visitor never aimed — the hazard withScrollAnchor exists for.
    document.addEventListener("pointerdown", function (e) {
      // A press on the form is the visitor taking charge, whether or not it
      // lands on something that produces a value.
      if (e.isTrusted && formRoot && formRoot.contains(e.target)) stepUserActed = true;
      var pressId = sectionIdForNode(e.target);
      // A press anywhere but the pinned card is the visitor leaving it. The
      // header's own handler re-pins if that is where they went.
      if (stepPinnedId && pressId !== stepPinnedId) stepPinnedId = null;
      noteAttention(e.target);
      // A locked card's header does nothing when the click arrives, so a
      // press on one is not a press the hand-over needs to wait for.
      pressedSectionId = pressId && SECTION_BOX_IDS[pressId] && sectionUnlocked[pressId] ? pressId : null;
    }, true);
    // Released is released even when no click follows — a drag off the
    // header, a cancelled touch. The attention window covers the sliver
    // between this and the click event itself.
    document.addEventListener("pointerup", function () {
      pressedSectionId = null;
    }, true);
    document.addEventListener("pointercancel", function () {
      pressedSectionId = null;
    }, true);
    document.addEventListener("click", function (e) {
      if (stepModeEnabled() && pressWasOnPendingCard(e.target)) return;
      scheduleSectionEval();
    }, true);
    // Leaving a card is the step mode's hand-over cue — a finished card holds
    // while the caret is still in it, so something has to run the pass once
    // the caret is gone. Deliberately not noteSectionInteraction: leaving a
    // section is not working in it.
    formRoot.addEventListener("focusout", function (e) {
      // The report's own blur nudge fires this. It is not the visitor leaving.
      if (stepNudging) return;
      var to = e.relatedTarget;
      if (!to || !formRoot.contains(to)) releaseAttentionOnBlur();
      scheduleSectionEval();
    });
    evaluateSections({
      initial: true
    });
    // A pre-fill link resolves before the sections exist, so its request to
    // open everything is replayed here, once there is something to open.
    openSectionsForPrefill();
    // defaultContactTypeToStudent() ticks the radio through HubSpot, which
    // settles a tick later — without a second pass the form would open on the
    // contact-type question alone and then visibly expand.
    scheduleSectionEval();
    // HubSpot rebuilds fields on its own validation and inserts the Contact
    // Type dependent group mid-flow. Re-assigning is idempotent, so the
    // header this makes itself no-ops on the next callback.
    var observer = new MutationObserver(scheduleSectionEval);
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  /* =========================================================
     SECTION BOXES — card containers with collapse-to-summary
     -----------------------------------------------------------
     Study / Programs / Campus / Finish each live in a white card with the
     section title as its header. A completed section collapses to a
     one-line answer summary with an Edit link once a later section has
     opened; expanding is a click (or just focusing anything inside). The
     submit button stays outside the Finish card as the page-level CTA.

     The section walker never needed nodes to move — groups are recomputed
     from the live DOM each pass — so adoption happens inside
     evaluateSections: any top-level node belonging to a boxed section is
     re-seated into that section's card, and the MutationObserver already
     re-runs the pass when HubSpot inserts nodes elsewhere. Collapse is a
     grid-rows squeeze (never display:none), so fieldVisibleInSection and
     the completeness checks keep reading collapsed fields as present.
     ========================================================= */
  var SECTION_BOX_IDS = {
    contact: true,
    study: true,
    programs: true,
    campus: true,
    finish: true
  };
  var sectionBoxes = {};
  // Someone who opened or closed a card by hand has answered the question of
  // where they want it — auto-collapse stands down for that card. Manual
  // state is authoritative: the auto rule below never overrides either map.
  var sectionBoxManualOpen = {};
  var sectionBoxManualCollapsed = {};
  // The section the person is currently working in (last change/input/focus)
  // never auto-folds, even once it reads complete — picking a second subject
  // must not close the card mid-reach.
  var lastInteractedSectionId = null;
  function noteSectionInteraction(target) {
    if (!target || !target.closest) return;
    if (target.closest(".contour-section-box__header")) return;
    var el = target.closest("[data-contour-section]");
    if (el) lastInteractedSectionId = el.getAttribute("data-contour-section");
    // Kept for scroll anchoring: the thing they just touched is the thing
    // that must not move under them when a card folds.
    if (target.getBoundingClientRect) lastInteractedEl = target;
  }
  var lastInteractedEl = null;
  /* Folding a card above the viewport takes its height out of the page, and
     everything below jumps up — the tile under the cursor is suddenly a
     different tile, and a click lands on the wrong subject. So every pass
     that can change a card's height runs inside this: pick whatever the
     visitor is working on, note where it sits on screen, and put it back
     there afterwards by scrolling the same distance the layout moved
     (Amrit, 23 Aug). */
  // Climbs to something that actually occupies space. The tile checkboxes and
  // radios are visually hidden in favour of their labels, so the element that
  // was clicked measures zero and would anchor the page to a point with no
  // position of its own.
  function laidOutAncestor(el) {
    var viewport = window.innerHeight || 0;
    var hops = 0;
    while (el && hops < 5) {
      if (el.getBoundingClientRect) {
        var rect = el.getBoundingClientRect();
        if (rect.height > 0 && rect.bottom > 0 && rect.top < viewport) return el;
      }
      el = el.parentElement;
      hops += 1;
    }
    return null;
  }
  function scrollAnchorElement() {
    // The thing they just touched comes first, ahead of whatever holds the
    // caret: focus is often left in an earlier section (a text field they
    // tabbed out of), and that section is usually the one about to fold, so
    // anchoring to it measures a card that is collapsing rather than the
    // content that is moving.
    var candidates = [lastInteractedEl, document.activeElement];
    for (var i = 0; i < candidates.length; i++) {
      var el = candidates[i];
      if (!el || el === document.body || !el.isConnected) continue;
      if (!formRoot || !formRoot.contains(el)) continue;
      // An anchor inside a folded card has no position of its own, and one
      // inside a card that is mid-fold reports the height it is leaving.
      if (el.closest && el.closest(".contour-section-box--collapsed")) continue;
      var found = laidOutAncestor(el);
      if (found) return found;
    }
    // Nothing to go on (a pass triggered by the form itself): hold whichever
    // card the viewport is looking at, so the page still does not lurch.
    var viewport = window.innerHeight || 0;
    var boxes = qAll(".contour-section-box");
    for (var j = 0; j < boxes.length; j++) {
      var r = boxes[j].getBoundingClientRect();
      if (r.height > 0 && r.bottom > 0 && r.top < viewport) return boxes[j];
    }
    return null;
  }
  /* The fold is animated, so the height does not leave the page in the same
     tick the class is set — measuring straight after the pass shows nothing
     moved, and the jump arrives over the next few frames. So the anchor is
     held for the length of the transition: every frame, whatever distance the
     anchor has drifted is scrolled back. It gives way to a deliberate scroll
     (a newly revealed section, an error) and to the visitor's own, since
     fighting either would be worse than the jump. */
  var COLLAPSE_ANIM_MS = 420;
  var anchorPin = null;
  var intentionalScrollAt = 0;
  function noteIntentionalScroll() {
    intentionalScrollAt = Date.now();
  }
  // preferred: an element the caller knows is the right thing to hold still,
  // with the position it held before the change. A header the visitor just
  // pressed beats anything guessed from focus.
  function withScrollAnchor(fn, preferred) {
    var anchor = preferred && preferred.el && preferred.el.isConnected ? preferred.el : scrollAnchorElement();
    // Nothing laid out to hold — every card is still behind the intake-year
    // gate — leaves both null, and null === null must not read preferred.top.
    var before = preferred && anchor === preferred.el ? preferred.top : anchor ? anchor.getBoundingClientRect().top : null;
    var changed = fn();
    if (!changed || !anchor || before === null || !anchor.isConnected) return;
    pinScrollAnchor(anchor, before);
  }
  function pinScrollAnchor(anchor, before) {
    if (!window.requestAnimationFrame) return;
    var now = Date.now();
    // A press landing inside the previous fold's animation window retargets
    // the running pin rather than being dropped: the newest press is the
    // thing the visitor chose to look at, and a fold with no anchor at all
    // leaves the page wherever the browser's own focus scroll threw it.
    if (anchorPin) {
      anchorPin.anchor = anchor;
      anchorPin.before = before;
      anchorPin.deadline = now + COLLAPSE_ANIM_MS;
      anchorPin.startedAt = now;
      return;
    }
    var pin = anchorPin = {
      anchor: anchor,
      before: before,
      deadline: now + COLLAPSE_ANIM_MS,
      startedAt: now
    };
    var cancelled = false;
    function cancel() {
      cancelled = true;
    }
    // A hand on the wheel outranks anything this function wants.
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchmove", cancel, { passive: true });
    function stop() {
      anchorPin = null;
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchmove", cancel);
    }
    function frame() {
      if (cancelled || Date.now() > pin.deadline || !pin.anchor.isConnected) return stop();
      // A reveal or an error report asked for the page to move on purpose.
      if (intentionalScrollAt > pin.startedAt) return stop();
      var rect = pin.anchor.getBoundingClientRect();
      if (rect.height === 0) return stop();
      // An anchor inside a folded card has left the screen and means nothing.
      // Its header has not — a folding card's header is the one part of it
      // that stays put, which makes it the best anchor a fold can have.
      if (pin.anchor.closest && !pin.anchor.closest(".contour-section-box__header") && pin.anchor.closest(".contour-section-box--collapsed")) return stop();
      var delta = rect.top - pin.before;
      if (Math.abs(delta) >= 1) {
        var yBefore = window.scrollY;
        window.scrollBy(0, delta);
        // The page ran out of room: scrollBy against the top does nothing,
        // and a pin that can no longer hold its anchor has nothing left to
        // do but fight whoever scrolls next.
        if (window.scrollY === yBefore) return stop();
      }
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }
  function sectionBoxesEnabled() {
    return featureEnabled("sectionBoxes");
  }
  // The stepper needs cards to step through, and staff take signups out of
  // order — they get the whole form open, as with every other rule here.
  function stepModeEnabled() {
    return featureEnabled("stepSections") && sectionBoxesEnabled() && !isInternalMode();
  }
  // "Some form of staged disclosure is running." Both modes want the guardian
  // segment to arrive once the student rows are answered rather than landing
  // on the visitor all at once.
  function sectionFlowActive() {
    return featureEnabled("progressiveSections") || stepModeEnabled();
  }
  // The page caps the form at 768px, which put the longest campus address
  // ("Level 1/75-77 Railway Parade or Level 1/6-10 Kingsway") onto two lines
  // in a half-width tile. 880px gave the tiles the ~50px each they were
  // short of, and stays well inside the page's own 1296px content width. Only
  // the cap moves, so every narrower screen is untouched (Amrit, 23 Aug).
  // Nudged to 900px for a little more room in every desktop row — each
  // half-width tile gains ~10px, nothing re-wraps narrower, and the page's
  // own content width still has room to spare (Amrit, 20 Sep 2026).
  var FORM_WIDTH_CAP = 900;
  function injectFormWidthStyles() {
    if (!featureEnabled("widerForm")) return;
    if (!document.getElementById("contour-form-width-styles")) {
      var style = document.createElement("style");
      style.id = "contour-form-width-styles";
      style.textContent =
        // The page's own stylesheet carries !important on some width rules,
        // which beats a plain rule from here however late it lands, so every
        // rule in this block is marked too (Amrit, 20 Sep 2026).
        ".container-form { max-width: " + FORM_WIDTH_CAP + "px !important; }" +
        ".hs-form { max-width: " + FORM_WIDTH_CAP + "px !important; }" +
        ".contour-form-width-host { max-width: " + FORM_WIDTH_CAP + "px !important; }";
      document.head.appendChild(style);
    }
    liftFormWidthCaps();
  }
  // Staging wraps the form in .container-form, production in .container-small
  // — both 48rem in the Webflow stylesheet, but only the first is named in the
  // rule above, so the addresses started wrapping again once production got
  // its own page. Rather than chase class names, walk the form's own ancestors
  // and lift whichever ones are actually holding it under 880px. Only caps
  // below the target move, so a full-width section stays full width, and
  // width: 100% still keeps every narrower screen where it was
  // (Amrit, 3 Sep 2026).
  function liftFormWidthCaps() {
    if (!formRoot || !window.getComputedStyle) return;
    var node = formRoot.parentElement;
    while (node && node !== document.body) {
      // Only pixel caps count: "none" is no cap at all, and a percentage is
      // measured against a parent this loop is about to visit anyway.
      var maxWidth = window.getComputedStyle(node).maxWidth || "";
      var cap = /px$/.test(maxWidth) ? parseFloat(maxWidth) : NaN;
      if (cap > 0 && cap < FORM_WIDTH_CAP) node.classList.add("contour-form-width-host");
      node = node.parentElement;
    }
  }
  function injectSectionBoxStyles() {
    if (document.getElementById("contour-section-box-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-section-box-styles";
    var box = ".hs-form .contour-section-box";
    style.textContent = "" +
      box + " { margin: 0 0 20px; border: 1px solid rgba(12, 49, 102, 0.12); border-radius: 16px; background: #FFFFFF; box-shadow: 0 1px 3px rgba(12, 49, 102, 0.06); }" +
      box + "--empty { display: none; }" +
      // The page's nav is sticky, so a card scrolled hard to the top would
      // sit under it. 96px cleared the nav but read as too tight on the live
      // page — the card wants a strip of daylight under the bar, not to butt
      // against it (Akshay, 31 Aug 2026).
      box + " { scroll-margin-top: 125px; }" +
      // The header is a slim band in the person-tabs voice — small caps on a
      // faint navy wash — so it reads as the section's chrome, one tier above
      // the field labels inside, rather than a second bold label.
      // The band holds one height whatever is in it. The pencil, the dash and
      // the tick disc are all taller than the title's line box and each of
      // them comes and goes with the card's state, so a band sized by its
      // contents grew the moment the dash appeared — the intake card, which
      // only earns its dash once a year is picked, visibly stepped down as
      // the visitor answered it (Amrit, 8 Sep 2026). min-height is the
      // tallest of them plus the band's own padding and rule.
      box + "__header { display: flex; align-items: center; gap: 12px; box-sizing: border-box; width: 100%; min-height: 53px; margin: 0; padding: 12px 22px; background: rgba(12, 49, 102, 0.045); border: 0; border-bottom: 1px solid rgba(12, 49, 102, 0.07); text-align: left; font: inherit; color: inherit; cursor: default; border-radius: 16px 16px 0 0; }" +
      box + "--collapsed .contour-section-box__header { border-radius: 16px; border-bottom-color: transparent; }" +
      box + "__header--togglable { cursor: pointer; }" +
      box + "--collapsed .contour-section-box__header:hover { background: rgba(12, 49, 102, 0.08); }" +
      // Blue disc + white tick — the same mark as the subject tiles, the one
      // confirmation glyph the design keeps. It was lime until the highlighter
      // was reserved for CTAs, where it does the most work (Angad, 25 Aug
      // 2026); the prefill banner's badge is still lime, being a badge rather
      // than a confirmation.
      // No ring on the band either way: the disc has enough contrast against
      // the navy to carry itself, and it goes one step larger than the tiles'
      // so the tick reads at this size (Amrit, 22 Aug).
      box + '__status { flex: 0 0 auto; display: none; align-items: center; justify-content: center; width: 24px; height: 24px; box-sizing: border-box; border-radius: 50%; border: 2px solid #FFFFFF; background: #007AFF; color: #FFFFFF; }' +
      box + "__status svg { display: block; }" +
      box + "--collapsed .contour-section-box__status { display: flex; }" +
      box + "__title { flex: 0 0 auto; font-weight: " + headerFontWeight(700, 600) + "; " + headerCapsCss(12.5, "0.08em", 14.5) + " color: #0C3166; }" +
      box + "__summary { flex: 1 1 auto; min-width: 0; display: none; font-size: 13.5px; font-weight: 500; color: #6b7280; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }" +
      box + "--collapsed .contour-section-box__summary { display: block; }" +
      box + "__action { flex: 0 0 auto; display: none; align-items: center; justify-content: center; width: 28px; height: 28px; margin-left: auto; border-radius: 50%; color: #0C3166; transition: background-color 0.15s ease; }" +
      box + "--collapsed .contour-section-box__action { display: inline-flex; }" +
      box + "--collapsed .contour-section-box__header:hover .contour-section-box__action { background: rgba(12, 49, 102, 0.10); }" +
      box + "__action svg { display: block; }" +
      // The fold hint mirrors the pencil: same disc, same slot, shown only
      // while the card is open and its header will actually respond.
      box + "__collapse { flex: 0 0 auto; display: none; align-items: center; justify-content: center; width: 28px; height: 28px; margin-left: auto; border-radius: 50%; color: #0C3166; transition: background-color 0.15s ease; }" +
      box + ":not(.contour-section-box--collapsed):not(.contour-section-box--locked) .contour-section-box__header--togglable .contour-section-box__collapse { display: inline-flex; }" +
      box + ":not(.contour-section-box--collapsed):not(.contour-section-box--locked) .contour-section-box__header--togglable:hover .contour-section-box__collapse { background: rgba(12, 49, 102, 0.10); }" +
      box + "__collapse svg { display: block; }" +
      // 1fr/0fr squeeze instead of display:none: the fields stay "visible" to
      // every walker, and the height animates without measuring it.
      box + "__content { display: grid; grid-template-rows: 1fr; }" +
      // overflow stays visible while open: the school suggestion list drops
      // out of its box. The collapsed class clips, which the 0fr squeeze
      // needs anyway.
      // min-width belongs with min-height here, and it is load-bearing on
      // phones. As a grid item this div takes min-width: auto, which is its
      // min-content width — and in WebKit a fieldset's min-content never
      // drops below the widest field it holds, so the box sat at a fixed
      // 352px however narrow the screen was. Under about 370px that pushed
      // the document wider than the viewport: Safari then lets the page pan
      // and pinch out, which reads as the whole form shrinking and sliding
      // left with a dead gutter down the right. Blink shrinks the fieldset
      // on its own, which is why this never showed up in Chrome. Both halves
      // are needed — the grid item has to stop reserving min-content, and
      // the fieldset inside it has to be allowed to shrink (3 Sep 2026).
      box + "__content-inner { min-height: 0; min-width: 0; padding: 16px 22px 20px; }" +
      ".hs-form fieldset { min-width: 0 !important; }" +
      box + "--collapsed .contour-section-box__content { grid-template-rows: 0fr; }" +
      // visibility keeps collapsed fields out of the tab order; expansion
      // hooks (header, focusin, error links) bring them back first.
      box + "--collapsed .contour-section-box__content-inner { overflow: hidden; padding-top: 0; padding-bottom: 0; visibility: hidden; opacity: 0; }" +
      "@media (prefers-reduced-motion: no-preference) { " + box + "__content { transition: grid-template-rows 0.3s ease; } " + box + "__content-inner { transition: padding 0.3s ease, visibility 0.3s, opacity 0.25s ease; } }" +
      // Text-like inputs and every select (HubSpot's own and injected ones,
      // e.g. the phone widget's country box) take the page body colour
      // (#FFF9F1) so the fields read as wells cut into the white card; they
      // lift to white with focus.
      box + " select, " + box + ' input.hs-input:not([type="checkbox"]):not([type="radio"]) { background-color: #FFF9F1 !important; }' +
      box + " select:focus, " + box + ' input.hs-input:not([type="checkbox"]):not([type="radio"]):focus { background-color: #FFFFFF !important; }' +
      // The unselected "Are you a" card sits in the same well colour as the
      // inputs; selection still fills navy over it. Selector mirrors the page
      // stylesheet's radio-card rule — anything lighter loses on specificity.
      ".hs-form .contour-section-box .hs-fieldtype-radio .input > ul.inputs-list > li.hs-form-radio label.hs-form-radio-display:not(:has(input:checked)):not(:hover) { background-color: #FFF9F1 !important; }" +
      ".hs-form .contour-student-seg-hidden { display: none !important; }" +
      // Inside a card the person "box" (per-row borders + band headers)
      // flattens: fields sit directly on the card, and each segment is
      // announced by a hairline header — "You"-pill + label over a rule —
      // instead of a box within a box where everything blended white.
      // Alignment stays with the base rules: label on the right edge, and a
      // badged heading spreads so the YOU pill holds the left (Amrit, 22 Aug).
      // The separator runs through the text line rather than under it — the
      // label masks it with the card's white, the pill rides it with a white
      // ring, and the rule ties the two ends of the band together.
      // Height pinned rather than left to content: 6 + 18 + 6. The rule below
      // is then placed at a whole 15px instead of at 50% of whatever each band
      // happened to measure, so the two bands cannot round to different device
      // rows — which is what had one reading heavier than the other (Amrit,
      // 25 Aug 2026).
      box + " .contour-person-tabs--static { background: none; border: 0; border-radius: 0; position: relative; box-sizing: border-box; height: 30px; padding: 6px 0 !important; margin: 24px 0 2px; }" +
      box + " .contour-person-tabs--static .contour-person-tabs__heading { min-height: 18px; line-height: 18px; }" +
      // On a pre-fill link the "Are you a" row above this is gone, so the
      // band leads the card and the 24px that separated it from the question
      // becomes dead space at the top (Amrit, 23 Aug).
      /* A true hairline where the screen can draw one. 1px of CSS is two
         device pixels on a retina display, which is why the rule reads heavier
         than a hairline should; 0.5px there is one device pixel and cannot be
         rounded away, because the rule sits at a whole 15px. Left at 1px below
         2dppx, where half a pixel is not a thing a screen can draw and asking
         for it risks the line vanishing (Amrit, 25 Aug 2026). */
      "@media (min-resolution: 2dppx) { " + box + " .contour-person-tabs--static::before { height: 0.5px; } }" +
      box + " .contour-person-tabs--static.contour-person-tabs--flush { margin-top: 2px; }" +
      box + " .contour-person-tabs--static.contour-person-tabs--beside-question { margin-top: 44px; }" +
      // With no pill beside it the rule starts at the band's own left edge and
      // takes its time coming up: it has the room the pill used to occupy, and
      // a longer taper is what keeps it from reading as a hard line drawn
      // across the card (Angad, 25 Aug 2026).
      box + ' .contour-person-tabs--static::before { content: ""; position: absolute; left: 0; right: 0; top: 15px; height: 1px; background: linear-gradient(to right, rgba(12, 49, 102, 0), rgba(12, 49, 102, 0) 60px, rgba(12, 49, 102, 0.85) 260px, rgba(12, 49, 102, 0.85)); }' +
      // A step up from the base 11.5/700 so the segment names read as
      // headers, while staying under the card band's 12.5px.
      // Level with the card's own band rather than a step under it: left-
      // aligned, this label now leads the rows beneath it instead of sitting
      // in the corner, so it carries a heading's weight (Amrit, 25 Aug 2026).
      box + " .contour-person-tabs__heading { font-size: " + headerFontSize(13, 15) + "; font-weight: " + headerFontWeight(800, 650) + "; }" +
      // Inside a pill the name has the ring (or the fill) doing the work of
      // marking it out, so the 15px/650 that lets a bare label stand above
      // the field labels reads oversized there — first seen filled, where
      // white on navy reads a size larger again, then confirmed on the
      // outline (Amrit, 4 Sep 2026). Either pill takes the collapsed
      // section card headers' 13.5px/600 (12.5/700 under caps); the marker
      // and plain states keep the bigger figures.
      (featureEnabled("personLabelOutline") || featureEnabled("personLabelFill") ? box + " .contour-person-tabs__heading { font-size: " + headerFontSize(12.5, 13.5) + "; font-weight: " + headerFontWeight(700, 600) + "; }" : "") +
      box + " .contour-person-tabs--static .contour-person-tabs__heading { position: relative; }" +
      // The lime marker stroke behind the label comes from the base person
      // group styles — the white mask that used to live here is gone with
      // it (the label-left rule below starts the separator past the label,
      // so nothing needs masking).
      box + " .contour-person-tabs--static .contour-person-tabs__you { position: relative; }" +
      // A band carrying the pill starts its rule past the pill instead of
      // running underneath it — the gradient's fade-in becomes the taper.
      // The offset comes from the measured pill width (set in
      // ensurePersonStaticHeader); the fallback keeps the rule clear of the
      // shortest sensible pill if a pass runs before it can be measured.
      box + ' .contour-person-tabs--static:has(.contour-person-tabs__you)::before { left: var(--contour-seg-rule-start, 46px); background: linear-gradient(to right, rgba(12, 49, 102, 0), rgba(12, 49, 102, 0.85) 48px, rgba(12, 49, 102, 0.85) calc(100% - 48px), rgba(12, 49, 102, 0)); }' +
      // Label on the left: the rule starts past it, measured, and the taper
      // turns round — short coming up out of the label, long going away at the
      // far edge. Last of the three, so it wins the tie on source order over
      // the two above, which it deliberately shares specificity with.
      // The solid run is the brand navy rather than the 0.14 wash it was — on
      // trial, so the number to put back is 0.14 in all six stops if it reads
      // too heavy (Amrit, 25 Aug 2026).
      // Solid where it leaves the label, tapering only at the far end. A rule
      // that fades in as well has two soft ends and reads as floating; the end
      // beside the text is where it is anchored, so it starts at full strength
      // and only the end going nowhere fades out (Amrit, 25 Aug 2026).
      // A 200px fade finishing 60px short of the edge. The 120px one ending
      // 10px short still read as a line that stopped rather than one that ran
      // out — a taper needs enough run to be seen as a taper, and enough clear
      // space after it that the eye is not looking for more (Amrit, 25 Aug).
      box + ' .contour-person-tabs--static.contour-person-tabs--label-left::before { left: var(--contour-seg-rule-start, 130px); background: linear-gradient(to right, rgba(12, 49, 102, 0.85), rgba(12, 49, 102, 0.85) calc(100% - 260px), rgba(12, 49, 102, 0) calc(100% - 60px), rgba(12, 49, 102, 0)); }' +
      // Beside a filled navy pill the 0.85 wash reads as a different, greyer
      // blue leaving the pill; the rule takes the pill's own solid navy and
      // keeps the same taper (Amrit, 4 Sep 2026).
      (featureEnabled("personLabelFill") ? box + ' .contour-person-tabs--static.contour-person-tabs--label-left::before { background: linear-gradient(to right, #0C3166, #0C3166 calc(100% - 260px), rgba(12, 49, 102, 0) calc(100% - 60px), rgba(12, 49, 102, 0)); }' : "") +
      box + " .contour-person-tabs--mid { margin-top: 26px; border-top: 0; }" +
      box + " .contour-person-group-host { margin-bottom: 0 !important; }" +
      box + " .contour-person-group-host > .contour-person-card__row { border: 0 !important; border-radius: 0 !important; }" +
      box + " .contour-person-group-host > .hs_student_first_name.contour-person-card__row, " + box + " .contour-person-group-host > .hs_student_email.contour-person-card__row { padding: 12px 12px 18px 0 !important; }" +
      box + " .contour-person-group-host > .hs_student_last_name.contour-person-card__row, " + box + " .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { padding: 12px 0 18px 12px !important; }" +
      box + " fieldset.contour-person-card__row--guardian, " + box + " fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom { border: 0 !important; border-radius: 0 !important; margin-bottom: 0 !important; }" +
      box + " fieldset.contour-person-card__row--guardian > .hs-form-field { padding: 12px 12px 18px 0 !important; }" +
      box + " fieldset.contour-person-card__row--guardian > .hs-form-field + .hs-form-field { padding: 12px 0 18px 12px !important; }" +
      box + " fieldset.contour-person-card__row--guardian.contour-person-card__row--bottom > .hs-form-field { padding-bottom: 16px !important; }" +
      "@media screen and (max-width: 767px) {" +
      " " + box + " .contour-person-tabs--static { padding: 6px 2px 8px !important; }" +
      " " + box + " .contour-person-group-host > .contour-person-card__row { border: 0 !important; padding: 10px 0 14px !important; }" +
      // The two-column gutter above is set per field — `.hs_student_last_name`
      // and `.hs_student_phone_number` carry the 12px padding-left, the other
      // two the mirrored padding-right — so a reset written against the shared
      // `.contour-person-card__row` class alone is one class short of them and
      // loses the tie on specificity, !important on both sides or not. Media
      // queries buy no specificity. The rows then stack full width but keep
      // the gutter, and the second field of each pair sits 12px in from the
      // first while the first is 12px short on the right — the misalignment
      // reported on a phone (Amrit, 3 Sep 2026). Repeating the four chains is
      // the same shape as the guardian reset on the line below, which is why
      // that variant was never affected.
      " " + box + " .contour-person-group-host > .hs_student_first_name.contour-person-card__row, " + box + " .contour-person-group-host > .hs_student_last_name.contour-person-card__row, " + box + " .contour-person-group-host > .hs_student_email.contour-person-card__row, " + box + " .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { padding: 10px 0 14px !important; }" +
      " " + box + " fieldset.contour-person-card__row--guardian > .hs-form-field, " + box + " fieldset.contour-person-card__row--guardian > .hs-form-field + .hs-form-field { padding: 10px 0 14px !important; }" +
      "}" +
      // "Preferred Campuses" under the "Preferred Campus" band and "Program
      // Interest" under "Programs and Subjects" said the same thing twice —
      // the bands carry it. sr-only keeps both announced.
      box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses > label, ' + box + '[data-contour-section="programs"] .hs_program_interest > label { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }' +
      (featureEnabled("sectionHeaderTheme2") ?
        // Theme 2: the header band flips to navy with the text knocked out
        // white — Edit takes the highlighter, the summary a soft white. The
        // grey-band rules above still ship so a page can flip back with
        // window.ContourForm1Config = { sectionHeaderTheme2: false }.
        box + "__header { background: #0C3166; border-bottom-color: rgba(255, 255, 255, 0.10); }" +
        box + "--collapsed .contour-section-box__header:hover { background: #123B73; }" +
        box + "__title { color: #FFFFFF; }" +
        box + "__summary { color: rgba(255, 255, 255, 0.72); }" +
        // White pencil: the blue disc stays the band's one accent, and the
        // icon sits in the same voice as the title text (Amrit, 22 Aug).
        box + "__action { color: #FFFFFF; }" +
        box + "__collapse { color: #FFFFFF; }" +
        box + ":not(.contour-section-box--collapsed):not(.contour-section-box--locked) .contour-section-box__header--togglable:hover .contour-section-box__collapse { background: rgba(255, 255, 255, 0.12); }" +
        box + "--collapsed .contour-section-box__header:hover .contour-section-box__action { background: rgba(255, 255, 255, 0.12); }" +
        ""
        : "") +
      // The country box now carries its dial code, so it needs the room; the
      // number box has it to spare, being one national number wide.
      // The :not() chain is the page stylesheet's own, repeated so this wins
      // the cascade against it — both rules carry !important, so it comes down
      // to specificity, and three attribute selectors are worth more than the
      // extra class this adds.
      /* 33% of the row, Amrit's number after seeing 44%. At 397px that is
         131px, and "Australia (+61)" measures 170, so the label clips — the
         country name is what goes, since the code is at the end. Called out
         rather than quietly widened: the closed box of a native select shows
         the selected option's own text, so the only way to keep the code
         visible at this width is to put it first ("+61 Australia"), which is
         a copy decision rather than a CSS one.

         Both widgets: the guardian's box is HubSpot's .hs-fieldtype-intl-phone
         and the student's is the .contour-intl-phone this file builds, and
         only the first had been done (Angad, 25 Aug 2026).

         The group is a flex row and the page caps the country box at 130px
         with flex: 0 0 auto, so width alone changes nothing — the basis and
         the cap have to go with it, and the :not() chain is the page
         stylesheet's own, repeated to win the cascade against it. */
      box + ' .hs-fieldtype-intl-phone select.hs-input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), ' + box + ' .contour-intl-phone select.hs-input:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { flex: 0 0 33% !important; width: 33% !important; max-width: none !important; min-width: 0 !important; }' +
      box + ' input.hs-input[type="tel"]:not(.contour-phone-real):not([type="checkbox"]):not([type="radio"]) { flex: 1 1 auto !important; width: auto !important; min-width: 0 !important; }' +
      // The guardian row forces 100% on every .hs-input that is not one of the
      // page's own phone parts; ours is not one of those by design, so it says
      // so here instead of borrowing the class that would have it seeded.
      ".hs-form fieldset.contour-person-card__row--guardian input.contour-phone-proxy { width: auto !important; flex: 1 1 auto !important; min-width: 0 !important; }" +
      // A question, not a verdict: the form's own quiet helper-text voice, with
      // the correction as the only thing asking to be pressed.
      box + " .contour-email-suggest { margin-top: 6px; font-size: 13px; color: #6b7280; }" +
      box + " .contour-email-suggest__fix { appearance: none; -webkit-appearance: none; border: 0; background: none; padding: 0; font: inherit; font-weight: 700; color: #0C3166; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }" +
      box + " .contour-email-suggest__fix:hover { color: #007AFF; }" +
      box + " .contour-phone-note { margin-top: 6px; font-size: 13px; color: #6b7280; }" +
      // Hidden, not removed: the widget still composes from it, it still
      // carries the field name on the student's control, and every check in
      // this file still reads it. clip rather than display:none, so the widget
      // has a laid-out box to work with.
      box + ' input.hs-input.contour-phone-real:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { position: absolute !important; flex: 0 0 0 !important; width: 1px !important; min-width: 0 !important; height: 1px !important; padding: 0 !important; margin: -1px !important; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0 !important; opacity: 0 !important; }' +
      /* Campus tiles. Unpicked they take the page's own cream, so the card
         reads as a surface with wells cut into it rather than white boxes on
         white; picked they take #005FCC, which separates a chosen campus from
         the navy band above it in a way navy-on-navy cannot (Amrit, 25 Aug
         2026). :not(:has(input:checked)) mirrors the "Are you a" rule above —
         the page stylesheet's own shape, so this wins on specificity. */
      box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:not(:has(input:checked)) { background-color: #FFF9F1 !important; }' +
      box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) { background-color: #005FCC !important; border-color: #005FCC !important; }' +
      box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) span, ' + box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) .contour-campus-name, ' + box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox label.hs-form-checkbox-display:has(input:checked) .contour-campus-address { color: #FFFFFF !important; }' +
      /* The forced Online tile keeps the picked colour — it is picked — but
         drops the pointer cursor, so the one tile that will not answer a
         press stops inviting one. The note underneath says why. */
      box + '[data-contour-section="campus"] .hs_web_form__preferred_campuses li.hs-form-checkbox.contour-campus-option--locked label.hs-form-checkbox-display { cursor: default; }' +
      // Why Online is ticked when nobody ticked it.
      // 500 rather than the hint's 600: two lines of bold amber is a raised
      // voice for a sentence that is explaining a convenience.
      // 22px above rather than 14: the note follows a row of tall tiles, not a
      // line of text, so it needs the same air between it and the last tile
      // that the tiles have between their own rows.
      box + " .contour-campus-note { margin: 22px 0 0; padding: 11px 14px; border: 1px solid #f0d9a6; border-radius: 10px; background: #FFF3D6; color: #8a5a00; font-size: 13px; line-height: 1.5; font-weight: 500; }" +
      // The one remaining native control joins the palette.
      box + ' input[type="checkbox"][name="tos_privacy_consent"] { accent-color: #0C3166; }' +
      // The hr separators earned their keep on the flat form; cards make
      // their own edges.
      box + ' .contour-section-divider { display: none !important; }' +
      // The CTA holds the full card width — the finale of the cascade reads
      // at the same scale as the sections above it (Amrit, 22 Aug).
      ".hs-form .hs_submit.contour-submit-pending, .hs-form .hs-submit.contour-submit-pending { display: none; }" +
      ".hs-form .hs_submit .hs-button, .hs-form .hs-submit .hs-button { display: block; width: 100%; }" +
      // A card whose turn has not come. Present, measurable, obviously not
      // yet live: the navy band drops back to the grey wash it had before
      // theme 2, the whole card sits at half strength, and nothing on it
      // offers to be clicked. Three classes deep, so it wins over the theme-2
      // rules above wherever they overlap.
      // Not faded out — a card at half strength read as broken rather than as
      // waiting its turn. It keeps a navy edge, a navy title at reading
      // weight, a hollow ring where the finished card has its tick, and
      // the word PENDING in the slot the summary will fill (Angad, 23 Aug).
      box + "--locked { border-color: rgba(12, 49, 102, 0.22); }" +
      box + "--locked .contour-section-box__header, " + box + "--locked .contour-section-box__header:hover { background: rgba(12, 49, 102, 0.04); border-bottom-color: transparent; cursor: default; }" +
      box + "--locked .contour-section-box__title { color: rgba(12, 49, 102, 0.66); }" +
      box + "--locked .contour-section-box__status { display: flex; background: transparent; border-color: rgba(12, 49, 102, 0.28); }" +
      box + "--locked .contour-section-box__status svg { display: none; }" +
      // The state word, wherever it is used: set small against the far edge of
      // the band so it never reads as one of the answers.
      box + '--collapsed[data-contour-pending="1"] .contour-section-box__summary { display: block; text-align: right; font-weight: ' + headerFontWeight(700, 600) + '; ' + headerCapsCss(11, "0.09em") + ' }' +
      box + '--locked[data-contour-pending="1"] .contour-section-box__summary { color: rgba(12, 49, 102, 0.4); }' +
      // No pencil on a card there is no way into.
      box + "--locked .contour-section-box__action { display: none; }" +
      // A card a submit attempt found a problem in. The band takes the error
      // red so the mark is on the section, not only on the fields inside it,
      // and the tick disc becomes an exclamation.
      box + "--flagged { border-color: rgba(200, 16, 46, 0.35); }" +
      box + "--flagged .contour-section-box__header { background: #8A0C22; border-bottom-color: rgba(255, 255, 255, 0.12); }" +
      box + "--flagged .contour-section-box__header:hover { background: #A11029; }" +
      box + "--flagged .contour-section-box__title { color: #FFFFFF; }" +
      box + "--flagged .contour-section-box__summary { color: rgba(255, 255, 255, 0.75); }" +
      box + "--flagged .contour-section-box__action { color: #FFFFFF; }" +
      box + "--flagged .contour-section-box__collapse { color: #FFFFFF; }" +
      box + "--flagged .contour-section-box__status { display: flex; background: #FFFFFF; border-color: #FFFFFF; color: #8A0C22; }" +
      box + "--flagged .contour-section-box__status svg { display: none; }" +
      box + '--flagged .contour-section-box__status::after { content: "!"; font-size: 13px; font-weight: 800; line-height: 1; }' +
      // The disc used to show on every folded card, which was safe when only
      // a finished card could fold. In step mode any non-active card folds,
      // so an unfinished one wore a tick it had not earned — an empty
      // Academic Details reading as done (Angad, 24 Aug 2026). Unfinished and
      // folded now wears the same hollow ring as a pending card; the tick is
      // reserved for complete.
      box + '--collapsed[data-contour-complete="0"]:not(.contour-section-box--flagged) .contour-section-box__status { background: transparent; border-color: rgba(12, 49, 102, 0.28); }' +
      box + '--collapsed[data-contour-complete="0"]:not(.contour-section-box--flagged) .contour-section-box__status svg { display: none; }' +
      // On a navy band the navy ring is invisible, and the state word has to
      // hold its own against knocked-out white.
      box + '--collapsed[data-contour-complete="0"]:not(.contour-section-box--flagged):not(.contour-section-box--locked) .contour-section-box__status { border-color: rgba(255, 255, 255, 0.45); }' +
      box + '--collapsed[data-contour-pending="1"]:not(.contour-section-box--flagged):not(.contour-section-box--locked) .contour-section-box__summary { color: rgba(255, 255, 255, 0.55); }' +
      // Belt to the collapsed state's braces: the content is already clipped
      // and visibility:hidden, and a stray pointer cannot reach into it.
      box + "--locked .contour-section-box__content-inner { pointer-events: none; }" +
      // The CTA before the form is ready: still there, still clickable so the
      // gate can say what is missing, plainly not the live button yet.
      ".hs-form .hs_submit .hs-button.contour-submit--waiting, .hs-form .hs-submit .hs-button.contour-submit--waiting { background-color: rgba(12, 49, 102, 0.10) !important; border-color: transparent !important; color: rgba(12, 49, 102, 0.45) !important; box-shadow: none !important; }" +
      // The band's padding is the same on all four sides whether the card is
      // open or folded — the old "16px 16px 0" left the title pressed against
      // the band's bottom edge on an open card (Amrit, 29 Aug 2026).
      // 14px on top of the content rather than 6: the first question needs
      // the same air below the band that the band's own text has inside it.
      // The phone widgets stay a row on a phone: the page header's stylesheet
      // stands the guardian's into a column under 480px, and a full-width
      // country box over a full-width number box reads as two answers to one
      // question. The country box holds a bare "+61" at this width (see
      // shortCountryLabel), so a third of the row fits it. The :not() chain
      // is the page rule's own, repeated so this wins the cascade against
      // it — both carry !important, so it comes down to specificity.
      "@media (max-width: 767px) { " + box + "__header { min-height: 57px; padding: 14px 16px; } " + box + "__content-inner { padding: 14px 16px 18px; } " + box + ' .hs-fieldtype-intl-phone.hs-input:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { flex-direction: row !important; } ' + box + " .contour-intl-phone { flex-direction: row !important; } }";
    document.head.appendChild(style);
  }
  function ensureSectionBox(def, firstNode) {
    var existing = sectionBoxes[def.id];
    if (existing) return existing;
    if (!firstNode || !firstNode.parentNode) return null;
    injectSectionBoxStyles();
    var el = document.createElement("div");
    el.className = "contour-section-box";
    // The pin makes sectionIndicesIn place the whole card, contents and all,
    // in this section — even on a pass where its fields are mid-render.
    el.setAttribute("data-contour-section", def.id);
    var header = document.createElement("button");
    header.type = "button";
    header.className = "contour-section-box__header";
    header.setAttribute("aria-expanded", "true");
    var status = document.createElement("span");
    status.className = "contour-section-box__status";
    status.setAttribute("aria-hidden", "true");
    status.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" focusable="false"><path d="M20 6.5L9 17.5l-5-5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var title = document.createElement("span");
    title.className = "contour-section-box__title";
    var summary = document.createElement("span");
    summary.className = "contour-section-box__summary";
    var action = document.createElement("span");
    action.className = "contour-section-box__action";
    // Icon-only affordance; the sr-only text keeps "Edit" announced.
    action.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" focusable="false" aria-hidden="true"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="contour-sr-only">Edit</span>';
    // Open cards hint that the header folds them: a minimise dash in the
    // slot the pencil takes once the card is folded.
    var fold = document.createElement("span");
    fold.className = "contour-section-box__collapse";
    fold.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" focusable="false" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><span class="contour-sr-only">Collapse</span>';
    header.appendChild(status);
    header.appendChild(title);
    header.appendChild(summary);
    header.appendChild(action);
    header.appendChild(fold);
    var content = document.createElement("div");
    content.className = "contour-section-box__content";
    var inner = document.createElement("div");
    inner.className = "contour-section-box__content-inner";
    content.appendChild(inner);
    el.appendChild(header);
    el.appendChild(content);
    firstNode.parentNode.insertBefore(el, firstNode);
    header.addEventListener("click", function () {
      toggleSectionBox(def.id);
    });
    sectionBoxes[def.id] = {
      el: el,
      header: header,
      title: title,
      summary: summary,
      content: inner
    };
    return sectionBoxes[def.id];
  }
  function setSectionBoxCollapsed(id, collapsed) {
    var box = sectionBoxes[id];
    if (!box) return false;
    var was = box.el.classList.contains("contour-section-box--collapsed");
    box.el.classList.toggle("contour-section-box--collapsed", collapsed);
    // Write-if-changed: setAttribute records a mutation even when the value
    // is identical, and the section MutationObserver watches this subtree —
    // an unconditional write here kept evaluateSections looping forever.
    var expanded = collapsed ? "false" : "true";
    if (box.header.getAttribute("aria-expanded") !== expanded) box.header.setAttribute("aria-expanded", expanded);
    // Tab runs field to field. A collapsed card's header is the only way back
    // into it, so it belongs in the tab order; an open card's header only
    // folds what is already on screen, and having it interrupt every jump
    // between sections is a tax on keyboard filling (Amrit, 23 Aug).
    var tab = collapsed ? 0 : -1;
    if (box.header.tabIndex !== tab) box.header.tabIndex = tab;
    return was !== collapsed;
  }
  function toggleSectionBox(id) {
    var box = sectionBoxes[id];
    if (!box) return;
    if (stepModeEnabled()) {
      // A locked header is furniture: it shows the visitor how much form is
      // left and nothing more.
      if (!sectionUnlocked[id]) return;
      if (draftCacheEnabled()) {
        draftUserTouched = true;
        scheduleDraftSave();
      }
      // Whichever way this click goes, the visitor has just chosen where they
      // want this card — the pre-fill pin has had its say, and so has the
      // window where the form gets to pick open cards for itself.
      stepPinnedId = null;
      stepUserActed = true;
      if (box.el.classList.contains("contour-section-box--collapsed")) {
        sectionVisited[id] = true;
        // Manual state is authoritative both ways: a hand-opened card is out
        // of the automatic rule's reach entirely, not just favoured by it.
        sectionBoxManualOpen[id] = true;
        delete sectionBoxManualCollapsed[id];
        stepEverOpened[id] = true;
        setActiveSection(id);
        // The click is an interaction with the section too: it keeps the card
        // open through the pass that follows.
        lastInteractedSectionId = id;
        stepPressAnchor = box.header.getBoundingClientRect ? {
          el: box.header,
          top: box.header.getBoundingClientRect().top
        } : null;
        setSectionBoxCollapsed(id, false);
        // Safari does not focus a button on click. Quietly: the browser's own
        // focus scroll would teleport the page and the anchor pin would drag
        // it back, a visible jerk. Holding position is the pin's job.
        focusQuietly(box.header);
      } else {
        // A deliberate press on an open card's header folds it, finished or
        // not — the header is now the only thing that folds a card, so the
        // press must always work; the PENDING summary keeps an unfinished
        // state visible, and clicking again reopens it (Amrit, 1 Sep 2026).
        sectionBoxManualCollapsed[id] = true;
        delete sectionBoxManualOpen[id];
        delete stepEverOpened[id];
        if (activeSectionId === id) setActiveSection(null);
        setSectionBoxCollapsed(id, true);
      }
      scheduleSectionEval();
      return;
    }
    // Opening or folding a card by hand is worth remembering across a
    // refresh, and it is the visitor's own doing, so it starts a draft the
    // same way typing does.
    if (draftCacheEnabled()) {
      draftUserTouched = true;
      scheduleDraftSave();
    }
    if (box.el.classList.contains("contour-section-box--collapsed")) {
      sectionBoxManualOpen[id] = true;
      delete sectionBoxManualCollapsed[id];
      // The click is also an interaction with the section: with the header
      // focused and this id marked current, the working-here guard holds the
      // card open even if a pass lands before the manual maps are read.
      lastInteractedSectionId = id;
      setSectionBoxCollapsed(id, false);
      return;
    }
    // A deliberate fold works on any card now, half-answered included — the
    // header is the only thing that collapses a card, so it must always
    // respond; the missing answers stay reachable behind one more click
    // (Amrit, 1 Sep 2026).
    sectionBoxManualCollapsed[id] = true;
    delete sectionBoxManualOpen[id];
    setSectionBoxCollapsed(id, true);
  }
  // respectManualCollapse is for the pre-fill path, which opens the cards as a
  // courtesy rather than a necessity: a card the visitor folded themselves
  // stays folded. A submit attempt passes nothing and opens everything —
  // there is no arguing with "you cannot fix an error you cannot see".
  function expandAllSectionBoxes(respectManualCollapse) {
    if (stepModeEnabled()) {
      // Step mode has no "all open" state to reach for — one card is open at
      // a time by design. What a whole-form handover actually needs is the
      // locks off, so every card can be opened and every error inside one can
      // be reached; which card is open is then the ordinary rule's business.
      unlockAllSectionSteps();
      scheduleSectionEval();
      return;
    }
    Object.keys(sectionBoxes).forEach(function (id) {
      if (respectManualCollapse && sectionBoxManualCollapsed[id]) return;
      sectionBoxManualOpen[id] = true;
      delete sectionBoxManualCollapsed[id];
      setSectionBoxCollapsed(id, false);
    });
  }
  function expandSectionBoxForWrap(wrap) {
    if (!wrap || !wrap.closest) return;
    // The header runs its own toggle; going through here as well would
    // expand on its focusin and then collapse again on its click.
    if (wrap.closest(".contour-section-box__header")) return;
    var el = wrap.closest(".contour-section-box--collapsed");
    if (!el) return;
    var id = el.getAttribute("data-contour-section");
    if (!id) return;
    if (stepModeEnabled()) {
      // Being focused into a folded card means an error link or a draft sent
      // the visitor there. It becomes the open one, and it unlocks: the only
      // way focus reaches a locked card is a submit attempt, which has taken
      // the locks off already.
      sectionUnlocked[id] = true;
      sectionVisited[id] = true;
      // Sent-to cards join the open set the same way a turn does, and a
      // manual fold gives way — an error link must land somewhere visible.
      stepEverOpened[id] = true;
      delete sectionBoxManualCollapsed[id];
      setActiveSection(id);
      lastInteractedSectionId = id;
      // Opened here and now rather than on the queued pass: the field being
      // focused is inside this card, and a tick spent focused into something
      // with visibility:hidden is a tick the caret is nowhere.
      setSectionBoxCollapsed(id, false);
      scheduleSectionEval();
      return;
    }
    sectionBoxManualOpen[id] = true;
    delete sectionBoxManualCollapsed[id];
    setSectionBoxCollapsed(id, false);
  }
  // Top-level nodes that belong to a boxed section move into its card. The
  // submit button is deliberately left out: the CTA belongs to the page, not
  // to the Finish card. Returns whether anything moved so the caller knows
  // its groups are stale.
  function adoptSectionBoxNodes(groups) {
    if (!sectionBoxesEnabled()) return false;
    var moved = false;
    SECTION_DEFS.forEach(function (def, index) {
      if (!SECTION_BOX_IDS[def.id]) return;
      var box = sectionBoxes[def.id];
      var outside = groups[index].filter(function (node) {
        if (node.classList && node.classList.contains("hs_submit")) return false;
        // HubSpot's own error rollup stays where React rendered it. Adopted into
        // a card, React's removeChild on the form throws once the last error
        // clears, and the whole form unmounts (4 Oct 2026).
        if (node.classList && node.classList.contains("hs_error_rollup")) return false;
        // Page-level furniture rides above the cards, whatever section the
        // context walk files it under.
        // The error summary is pinned to the closing section so disclosure
        // keeps it with the submit button, but it is not part of that card —
        // adopted, it ended up nested inside Final Details, which read as the
        // whole form's problem being that one section's.
        if (node.id === ERROR_SUMMARY_ID) return false;
        if (node.id === "contour-prefill-banner" || node.id === "contour-form-loader" || node.classList && node.classList.contains("contour-restore-banner")) return false;
        return !box || node !== box.el && !box.el.contains(node);
      });
      if (outside.length === 0) return;
      box = ensureSectionBox(def, outside[0]);
      if (!box) return;
      outside.forEach(function (node) {
        // The card's visibility carries the section state from here — a
        // stale per-node mark would read as a hidden field forever.
        setNodeSectionHidden(node, false);
        box.content.appendChild(node);
        moved = true;
      });
    });
    // The person band anchors itself before the first person row; once that
    // row moves into the contact card the band must follow, and its own
    // re-seat only runs inside updatePersonGroups.
    if (moved) updatePersonGroups();
    return moved;
  }
  function sectionBoxSummary(def) {
    if (def.id === "contact") {
      var name = [getValue('[name="firstname"]'), getValue('[name="lastname"]')].filter(Boolean).join(" ");
      var parts = [name, getValue(FIELD_SELECTORS.emailTemp)];
      if (isGuardianContactType()) {
        var student = [getValue('[name="student_first_name"]'), getValue('[name="student_last_name"]')].filter(Boolean).join(" ");
        if (student) parts.push("Student: " + student);
      }
      return parts.filter(Boolean).join(" \u00b7 ");
    }
    if (def.id === "study") {
      var intake = getValue(FIELD_SELECTORS.intakeYear);
      return [getValue(FIELD_SELECTORS.location), getValue(FIELD_SELECTORS.yearLevel), intake ? intake + " intake" : "", getValue(FIELD_SELECTORS.schoolText)].filter(Boolean).join(" \u00b7 ");
    }
    if (def.id === "programs") {
      var parts = [];
      qAll(FIELD_SELECTORS.programInterest).forEach(function (opt, index) {
        if (!opt.checked) return;
        var config = matchCardConfig(opt, index);
        parts.push(config ? config.title : optionLabelText(opt));
      });
      var subjects = qAll(FIELD_SELECTORS.interestedSubjects).filter(function (opt) {
        return opt.checked;
      }).length;
      if (subjects) parts.push(subjects === 1 ? "1 subject" : subjects + " subjects");
      // Where nothing runs for the location and year level there is nothing to
      // pick, so the card folds complete with nothing to show for itself — a
      // tick over a blank line. It reports what actually happened.
      if (parts.length === 0) {
        var waitlist = q('input[name="join_no_program_waitlist"]');
        var offered = waitlist && isElementVisible(fieldWrapper(waitlist));
        if (waitlist && waitlist.checked) return "Waitlist joined";
        if (offered) return "No programs available yet";
      }
      return parts.join(" \u00b7 ");
    }
    if (def.id === "finish") {
      var referral = getValue(FIELD_SELECTORS.referral);
      // Read the box rather than assert it. This line was unconditional, so a
      // folded Final Details claimed the terms had been agreed before anyone
      // had ticked anything (Angad, 24 Aug 2026).
      var consent = q('input[name="tos_privacy_consent"]');
      return [referral, consent && consent.checked ? "Terms agreed" : ""].filter(Boolean).join(" \u00b7 ");
    }
    if (def.id === "campus") {
      return qAll(FIELD_SELECTORS.campus).filter(function (opt) {
        return opt.checked && !isAbsorbedGlenCampusOption(opt);
      }).map(function (opt) {
        // Suburb only — enhanceCampusLabels split the label into name and
        // address spans, so the address never carries brackets to strip on.
        var label = opt.closest("label");
        var name = label && label.querySelector(".contour-campus-name");
        return (name ? name.textContent : optionLabelText(opt).replace(/\s*\(.*$/, "")).trim();
      }).join(", ");
    }
    return "";
  }
  /* On the Guardian flow both segments arrive on the pick, a beat apart:
     the Guardian band leads — the visitor leads with their own details —
     and the Student band and rows follow 90ms later, while the guardian
     beat is still travelling. One after the other, not one waiting on the
     other (Angad, 8 Sep 2026: the Student rows never showing up until the
     guardian rows were answered read as the form having nothing more to
     ask). studentSegmentAwaitsGuardian restores the older gate.

     Reveal-once, like sections: emptying a guardian field later never
     yanks filled student rows off the screen. */
  var studentSegmentRevealed = false;
  // The beat between the two bands, and the one evaluateSections puts
  // between two sections opening at once — the cascade is the same idea a
  // level down, so it keeps the same tempo.
  var PERSON_SEG_BEAT_MS = 90;
  var STUDENT_SEG_HIDDEN_CLASS = "contour-student-seg-hidden";
  function studentSegmentNodes() {
    var nodes = qAll('[data-contour-person-static="student"]');
    return nodes.concat(personGroupRows(PERSON_GROUPS[0]));
  }
  // Data on screen outranks the cascade: a prefill link or restored draft
  // that already holds the student's details must never hide them behind
  // the reveal — rows that already hold an answer disappearing looks like
  // the form ate them (Amrit, 22 Aug).
  function studentSegmentHasAnswer() {
    var fields = PERSON_GROUPS[0].fields;
    for (var i = 0; i < fields.length; i++) {
      var el = q(fields[i].selector);
      var wrap = el ? fieldWrapper(el) : null;
      if (wrap && fieldWrapperAnswered(wrap)) return true;
    }
    return false;
  }
  function guardianSegmentComplete() {
    var fields = PERSON_GROUPS[1].fields;
    for (var i = 0; i < fields.length; i++) {
      // The phone never gates the reveal: the intl widget's validity is the
      // flakiest thing on the card, and a guardian midway through their own
      // number would face a card that refuses to grow. It stays required
      // for submission.
      if (fields[i].selector === FIELD_SELECTORS.guardianPhone) continue;
      var el = q(fields[i].selector);
      var wrap = el ? fieldWrapper(el) : null;
      if (!wrap) continue;
      if (fieldWrapperInvalid(wrap)) return false;
      if (!fieldIsRequired(wrap)) continue;
      if (!fieldWrapperAnswered(wrap)) return false;
    }
    return true;
  }
  function updateStudentSegmentCascade() {
    var nodes = studentSegmentNodes();
    if (nodes.length === 0) return;
    // Off the Guardian flow the Student band heads the visitor's own fields,
    // so the cascade has to hand it back on the way out rather than return
    // early and leave the hidden class on (the Guardian-era version of this
    // blanked the contact card that way; Amrit, 22 Aug). Reveal-once still
    // holds per flow, so Student -> Guardian -> Student doesn't replay the
    // slide-in for rows already seen.
    if (!isGuardianContactType()) {
      nodes.forEach(function (node) {
        node.classList.remove(STUDENT_SEG_HIDDEN_CLASS);
      });
      return;
    }
    // Mid-render the static band can be standing before the dependent rows
    // land. Marking the segment revealed off the band alone would spend the
    // one animation this gets on a header with nothing under it, so the pass
    // waits for the rows — the MutationObserver runs it again.
    if (personGroupRows(PERSON_GROUPS[0]).length === 0) return;
    // Default: the pick shows both bands, so the gate is only the flow being
    // on. With studentSegmentAwaitsGuardian the Student band waits for the
    // guardian rows again. Either way it shows at once when disclosure is
    // off, for staff, and after anything that reveals the whole form (submit
    // attempt, prefill).
    var awaitsGuardian = featureEnabled("studentSegmentAwaitsGuardian");
    var show = studentSegmentRevealed || !sectionFlowActive() || isInternalMode() || studentSegmentHasAnswer() || !awaitsGuardian || guardianSegmentComplete();
    if (!show) {
      nodes.forEach(function (node) {
        node.classList.add(STUDENT_SEG_HIDDEN_CLASS);
      });
      return;
    }
    // One animation per flow, and the flag owns it rather than the class the
    // nodes happen to be carrying: on the default path nothing was ever
    // hidden, so there is no hidden class to read the transition off.
    var play = !studentSegmentRevealed;
    // The Guardian band is new to the visitor on this pass too, so it takes
    // the leading beat. Its rows are not touched: they were on screen before
    // the pick under "Your ..." labels, and re-sliding fields that never left
    // reads as a glitch rather than a reveal. Under the older gate the
    // guardian segment has been settled for a while — only the Student band
    // arrives, and it arrives without a delay in front of it.
    if (play && !awaitsGuardian) {
      qAll('[data-contour-person-static="guardian"]').forEach(function (band) {
        playReveal(band);
      });
    }
    var delay = awaitsGuardian ? 0 : PERSON_SEG_BEAT_MS;
    nodes.forEach(function (node) {
      node.classList.remove(STUDENT_SEG_HIDDEN_CLASS);
      if (play) playReveal(node, delay);
    });
    studentSegmentRevealed = true;
  }

  // "Started" = any visible field in the group holds an answer. Auto-collapse
  // waits for a later section to be started, not merely revealed — revealing
  // is the form's doing, an answer is the student's, and only the second one
  // means they have moved on.
  function groupStarted(nodes) {
    var entries = groupFieldWraps(nodes);
    for (var i = 0; i < entries.length; i++) {
      if (!fieldVisibleInSection(entries[i])) continue;
      if (fieldWrapperAnswered(entries[i].wrap)) return true;
    }
    return false;
  }
  /* =========================================================
     STEP MODE — every card on the page, one of them open
     -----------------------------------------------------------
     The cascade showed the form growing; this shows the whole shape of it up
     front and walks through it. All five cards render from first paint. The
     ones whose turn has not come are greyed and shut. Exactly one card is
     open — the first one still missing an answer — and it cannot be folded
     while it is still missing one.

     Two rules carry the whole thing:

       - a card unlocks when every card above it reads complete, and never
         re-locks. Editing an earlier answer must not take away a card the
         visitor has already been through;
       - the open card gives way once it is complete AND focus has left it.
         The focus half is what stops the subject list folding on the first
         tick of a three-tick answer.

     Locked cards are not openable, and that is deliberate rather than
     cautious: Year Level is disabled until the intake year is picked, School
     until location and intake are both in, and the subject list is built by
     the matrix from location + year + intake. A card opened out of turn shows
     fields that cannot answer yet or a subject list filtered against nothing.
     The fields inside keep no disabled attribute of their own — HubSpot drops
     disabled inputs from the submission and rebuilds these nodes on every
     re-render, so the lock lives on the card (Amrit, 23 Aug 2026).
     ========================================================= */
  var STEP_LOCKED_CLASS = "contour-section-box--locked";
  var STEP_FLAGGED_CLASS = "contour-section-box--flagged";
  var STEP_PENDING_LABEL = "Pending";
  var sectionUnlocked = {};
  var activeSectionId = null;
  // Which cards a submit attempt found something wrong in. Cleared per attempt
  // and per card as the card is put right, so the mark never outlives the
  // problem it is pointing at.
  var sectionFlagged = {};
  function sectionIdForNode(node) {
    var box = node && node.closest ? node.closest(".contour-section-box") : null;
    return box ? box.getAttribute("data-contour-section") : null;
  }
  // A field inside a card the form has not opened yet is not the visitor's
  // mistake — it is a question they have not been asked.
  function stepSectionReportable(wrap) {
    if (!wrap) return true;
    var id = sectionIdForNode(wrap);
    if (!id || !SECTION_BOX_IDS[id]) return true;
    return !!sectionUnlocked[id];
  }
  function setStepFlags(wraps) {
    sectionFlagged = {};
    wraps.forEach(function (wrap) {
      var id = sectionIdForNode(wrap);
      if (id && SECTION_BOX_IDS[id]) sectionFlagged[id] = true;
    });
  }
  function flagStepSections(wraps) {
    setStepFlags(wraps);
    // An error must be on screen to be fixable: the submit attempt unfolds
    // every card it flagged, manual folds included — a deliberate collapse
    // does not outrank "you cannot fix an error you cannot see".
    Object.keys(sectionFlagged).forEach(function (id) {
      delete sectionBoxManualCollapsed[id];
      stepEverOpened[id] = true;
    });
    // Applied here rather than left to the queued pass: this is the answer to
    // a button the visitor has just pressed, and a beat of nothing happening
    // reads as the press not having landed.
    Object.keys(sectionBoxes).forEach(function (id) {
      if (sectionBoxes[id]) sectionBoxes[id].el.classList.toggle(STEP_FLAGGED_CLASS, !!sectionFlagged[id]);
    });
    scheduleSectionEval();
  }
  /* Once a submit attempt has been turned down, the form stays in "here is
     what is missing" mode and the report follows the visitor forward. Without
     this the summary froze on the first card's problems: the four contact
     fields stayed listed long after they were filled, while the section that
     actually still needed answers carried no mark at all — so the next card
     read as done (Angad, 24 Aug 2026).

     The list is every field still missing from a card the form has actually
     opened, recomputed each pass. So it grows as cards unlock, drops each
     section as it is answered, and empties itself — hiding the block — when
     nothing is left. Cards the form has not reached stay out of it, which is
     the whole reason the report was narrowed in the first place. */
  var submitAttempted = false;
  var lastStepReportKey = null;
  var STEP_NUDGED_ATTR = "data-contour-step-nudged";
  var stepNudging = false;
  /* The band and the summary say a card is short of answers; the fields
     themselves have to say which ones. HubSpot draws its message from its own
     blur handler, so each reported field gets one synthetic blur — once, and
     only in the card that is open. A folded card full of red is what the
     narrowing was for (Angad, 24 Aug 2026). */
  function nudgeStepReport(wraps) {
    var pending = [];
    wraps.forEach(function (wrap) {
      if (!wrap.getAttribute || wrap.getAttribute(STEP_NUDGED_ATTR) === "1") return;
      var wrapSectionId = sectionIdForNode(wrap);
      var wrapSectionBox = wrapSectionId ? sectionBoxes[wrapSectionId] : null;
      if (!wrapSectionBox || wrapSectionBox.el.classList.contains("contour-section-box--collapsed")) return;
      // Once per field: the nudge dispatches focusout, which runs the section
      // pass, which would arrive back here and nudge it again.
      wrap.setAttribute(STEP_NUDGED_ATTR, "1");
      pending.push(wrap);
    });
    if (pending.length === 0) return;
    stepNudging = true;
    pending.forEach(nudgeNativeValidation);
    stepNudging = false;
    // HubSpot renders on its own schedule, and never validates the consent
    // checkbox outside a submit it no longer gets to run.
    [160, 650].forEach(function (delay) {
      setTimeout(function () {
        pending.forEach(ensureNativeRequiredFallback);
        dedupeFieldErrors();
        syncFieldErrorAria();
      }, delay);
    });
  }
  function refreshStepReport() {
    if (!submitAttempted) return;
    var wraps = [];
    function consider(wrap) {
      if (!wrap || wraps.indexOf(wrap) !== -1) return;
      if (!stepSectionReportable(wrap)) return;
      wraps.push(wrap);
    }
    for (var i = 0; i < submitValidators.length; i++) {
      var valid = true;
      try {
        valid = submitValidators[i].isValid();
      } catch (err) {
        valid = true;
      }
      if (valid) continue;
      try {
        consider(submitValidators[i].anchor());
      } catch (err) { }
    }
    nativeRequiredFailures().forEach(consider);
    // Rejected answers as well as missing ones. A field HubSpot has turned
    // down is answered, so nativeRequiredFailures never sees it — which left
    // a card that could not be submitted carrying no mark and contributing
    // nothing to the list, while its own message sat inside it.
    Array.prototype.forEach.call(formRoot.querySelectorAll("." + FIELD_WRAPPER_CLASS), function (wrap) {
      if (!fieldWrapperInvalid(wrap)) return;
      if (!isElementVisible(wrap)) return;
      consider(wrap);
    });
    wraps.sort(documentOrder);
    setStepFlags(wraps);
    nudgeStepReport(wraps);
    // The summary rewrites its own subtree and this pass runs from a
    // MutationObserver over the form, so rebuilding it on an unchanged list
    // would have the two feeding each other forever.
    var key = wraps.map(fieldSummaryLabel).join("|");
    if (key === lastStepReportKey) return;
    lastStepReportKey = key;
    if (wraps.length === 0) {
      hideFormErrorSummary();
      return;
    }
    showFormErrorSummary(wraps);
  }
  // An empty section is transparent here for the same reason it is to the
  // reveal walker: Preferred Campuses carries no field until a program that
  // has campuses is picked, and a section with nothing to answer must not be
  // the thing holding the rest of the form shut.
  function boxedSectionComplete(groups, index) {
    var nodes = groups[index];
    if (!groupHasVisibleField(nodes)) return true;
    return groupComplete(nodes);
  }
  /* A card gets its turn if it still needs an answer OR if it has never been
     opened. The second half matters more than it looks: a section can read
     complete without ever asking anything. Where no program runs for the
     location and year level, Program Interest drops its required mark and the
     card holds nothing but the waitlist offer — so the step walked straight
     past it, and the student went from Academic Details to Preferred Campuses
     having never been told there was nothing for them. Every card the form has
     something to show now gets seen (Angad, 24 Aug 2026). */
  var sectionVisited = {};
  function stepNeedsAttention(groups, index, def) {
    if (!SECTION_BOX_IDS[def.id] || !sectionBoxes[def.id]) return false;
    // Nothing to show at all: not a step, and it cannot be opened anyway —
    // an empty card is display:none.
    if (!groupHasVisibleField(groups[index])) return false;
    if (!sectionVisited[def.id]) return true;
    return !groupComplete(groups[index]);
  }
  /* Answers already in place before the visitor has done anything were given
     by someone who has seen the card — a restored draft, a pre-fill link — so
     the step must not march them back through it. Only sections that have
     actually been started count, or a fresh form would treat Programs as seen
     merely because nothing in it is required yet.

     Re-seeded every pass until the first real interaction rather than once: a
     draft restores asynchronously, and a single seeding on the first pass ran
     before the values landed, which put the visitor back at the top of a form
     they were halfway down. Adding a visit is idempotent, so repeating it
     costs nothing. */
  var stepInteracted = false;
  /* Separate from stepInteracted, and the difference matters. Seeding asks
     "has the visitor started answering?", which only a typed or chosen value
     settles. The settling bypass below asks "has the visitor done anything
     deliberate yet?", and a press on a card header is exactly that — sharing
     one flag meant a restored draft never left the settling window, so every
     pass reset the open card and a click on any other header opened it for a
     frame and lost it again (Angad, 24 Aug 2026). */
  var stepUserActed = false;
  function seedStepVisits(groups) {
    if (stepInteracted) return;
    SECTION_DEFS.forEach(function (def, index) {
      if (!SECTION_BOX_IDS[def.id]) return;
      if (groupStarted(groups[index]) && boxedSectionComplete(groups, index)) sectionVisited[def.id] = true;
    });
  }
  function refreshSectionUnlocks(groups) {
    var reached = true;
    SECTION_DEFS.forEach(function (def, index) {
      if (!SECTION_BOX_IDS[def.id]) return;
      if (reached) sectionUnlocked[def.id] = true;
      if (stepNeedsAttention(groups, index, def)) reached = false;
    });
    // Programs is not actually waiting on all of Academic Details — the
    // subject matrix needs location, intake year and year level, and nothing
    // in it cares about the school field. So the card unlocks (and the
    // eligibility edge above opens it) the moment those three are in, while
    // the school question stays open right above it. Campus stays on the
    // ordinary chain: it waits for a program AND the subjects that cover it,
    // a bare program pick is not enough (Amrit, 1 Sep 2026).
    if (!sectionUnlocked.programs && sectionUnlocked.study && matrixInputsAnswered()) sectionUnlocked.programs = true;
    // Campus comes out of PENDING on the first ticked subject (Amrit, 1 Sep
    // 2026) — a bare program pick is not enough, and the rest of Programs
    // (or the school field above) finishing is not required.
    if (!sectionUnlocked.campus && sectionUnlocked.programs && anySubjectTicked()) sectionUnlocked.campus = true;
  }
  function anySubjectTicked() {
    return qAll(FIELD_SELECTORS.interestedSubjects).some(function (input) {
      return input.checked;
    });
  }
  function matrixInputsAnswered() {
    var loc = q(FIELD_SELECTORS.location);
    var intake = q(FIELD_SELECTORS.intakeYear);
    var level = q(FIELD_SELECTORS.yearLevel);
    return !!(loc && loc.value && intake && intake.value && level && level.value);
  }
  // Anything that hands over the whole form — a submit attempt, a pre-fill
  // link, staff mode — has to take the locks off with it. Nobody can fix an
  // error inside a card the form refuses to open.
  function unlockAllSectionSteps() {
    SECTION_DEFS.forEach(function (def) {
      if (!SECTION_BOX_IDS[def.id]) return;
      sectionUnlocked[def.id] = true;
      // Handing the whole form over says every card has been seen. Without
      // this the step would insist on walking a pre-filled visitor back
      // through cards their record already answered.
      sectionVisited[def.id] = true;
    });
  }
  function nextStepSectionId(groups) {
    for (var i = 0; i < SECTION_DEFS.length; i++) {
      if (stepNeedsAttention(groups, i, SECTION_DEFS[i])) return SECTION_DEFS[i].id;
    }
    return null;
  }
  /* Where the visitor's attention is, which is not the same as where the caret
     is. Focus alone was too narrow: the gap between two subject tiles, a
     tile's outer strip, the card's own padding — none of it is focusable, so a
     click plainly aimed inside the card left focus on the body, and the card
     folded and handed over under a click meant to pick another subject
     (Angad, 24 Aug 2026). A pointer-down is read wherever it lands, including
     outside the form, so clicking away still releases the card. */
  var attentionSectionId = null;
  var attentionAt = 0;
  function noteAttention(target) {
    // A press on a card the form has not opened yet is not a move. Its header
    // does nothing by design, so it must not set the rest of the step going
    // either: pressing a PENDING header while a finished card was open folded
    // that card and opened the next one, which from the visitor's seat is a
    // press on one section opening a different one (Angad, 24 Aug 2026).
    var id = sectionIdForNode(target);
    if (id && SECTION_BOX_IDS[id] && !sectionUnlocked[id]) return;
    attentionSectionId = id;
    attentionAt = Date.now();
  }
  function pressWasOnPendingCard(target) {
    var id = sectionIdForNode(target);
    return !!(id && SECTION_BOX_IDS[id] && !sectionUnlocked[id]);
  }
  /* The card a pointer is held down on right now, when that card is one a
     click can open. Between pointerdown and click the eval pass still runs —
     the press has blurred the old card, so focusout schedules one — and that
     pass used to hand the form over to its own next step. Folding one card
     and opening another mid-press shifts the page under the pointer, the
     release lands somewhere the visitor never aimed, and the click event
     never reaches the header they pressed: a press on Preferred Campuses
     opened Final Details (Akshay, 31 Aug 2026). While this is set, the
     hand-over waits for the click's own handler to say where the visitor
     is going. */
  var pressedSectionId = null;
  // Focus leaving for nowhere in particular. Two very different things look
  // identical from here — a press on the card's own dead space, which focuses
  // nothing, and tabbing or blurring away — so they are told apart by whether
  // a press landed a moment ago. A click's focusout follows its own
  // pointerdown within a frame or two; nothing else does.
  var ATTENTION_CLICK_MS = 250;
  function releaseAttentionOnBlur() {
    if (Date.now() - attentionAt < ATTENTION_CLICK_MS) return;
    attentionSectionId = null;
  }
  function focusInsideBox(id) {
    var box = sectionBoxes[id];
    var active = document.activeElement;
    if (!box || !active || active === document.body) return false;
    return box.el.contains(active);
  }
  /* Which card is open. A hand-picked card (the pencil) sets this directly and
     then falls under the same two brakes as one the form opened itself, so
     there is no second rule for manual choices to drift out of step with:

       - an unfinished card holds. This is the "cannot be collapsed" rule seen
         from the other side — the form will not move on from a question that
         has no answer yet, whichever card that question is in;
       - a finished card holds while focus is still inside it, then hands over
         to the earliest card still missing something. Nothing left to miss
         means nothing is open, which is the right resting state for a form
         that is ready to send. */
  // A pre-fill link is the one case where the form itself knows better than
  // "first unanswered card": the record is already complete, so nothing would
  // be open, and the link exists to add subjects. The pin holds that card
  // open until the visitor moves somewhere else themselves.
  var stepPinnedId = null;
  // Cards the step has opened. Auto-collapse is gone: this set only grows
  // (manual folds live in sectionBoxManualCollapsed and are authoritative),
  // so every card that has had its turn stays on screen. It is rebuilt from
  // scratch each pass until the visitor's first deliberate act, which is how
  // a restored draft or a pre-fill lands with completed sections folded to
  // their summaries and only the cards still needing answers open.
  var stepEverOpened = {};
  // Eligibility edge per card: a section joins the open set the moment it
  // first becomes reachable (unlocked with something to show), answered or
  // not. Keyed to the transition rather than the state so a later manual
  // fold is not fought, and gated on stepUserActed so a restoring draft or a
  // pre-fill still lands with its completed sections folded. Without this a
  // card that arrives already complete never took a turn as the open step and
  // landed folded while its neighbours opened — MedPrep pre-ticks Online on
  // the campus card, which is exactly that (Amitav, 1 Sep 2026).
  var stepWasEligible = {};
  // When the open card last changed. A card that arrives already complete —
  // the waitlist one, or a section whose only field turned out not to apply —
  // would otherwise be handed over from in the same breath it opened, and
  // never actually be seen. It holds until the visitor does something.
  var activeOpenedAt = 0;
  /* What the visitor just pressed, and where it was on screen when they
     pressed it. Folding one card and opening another moves everything between
     them, and the header they aimed at can travel hundreds of pixels — so the
     page is held still against that header instead of being sent chasing after
     the card. Scrolling the page to the opened card was worse than the problem
     it fixed: a smooth scroll is still running when the next press comes, so
     the page slides while the visitor aims, and a header above the open card
     moves out from under the pointer before the click lands (Angad, 24 Aug
     2026). Nothing here reasons about where a card ought to end up. The thing
     that was clicked stays exactly where it was clicked. */
  var stepPressAnchor = null;
  function setActiveSection(id) {
    if (activeSectionId === id) return;
    activeSectionId = id;
    activeOpenedAt = Date.now();
  }
  function refreshActiveSection(groups) {
    if (stepPinnedId) {
      if (sectionBoxes[stepPinnedId]) {
        setActiveSection(stepPinnedId);
        return;
      }
      stepPinnedId = null;
    }
    var next = nextStepSectionId(groups);
    if (!activeSectionId || !sectionBoxes[activeSectionId]) {
      setActiveSection(next);
      return;
    }
    // Before the visitor does anything the form is still settling — a draft
    // arriving, HubSpot inserting a dependent group — and the open card is
    // whatever the answers say it should be. Holding a choice made during that
    // window is how a reload ended up back at the top of a half-filled form.
    if (!stepUserActed) {
      setActiveSection(next);
      return;
    }
    var index = sectionIndexById(activeSectionId);
    if (index !== -1 && !boxedSectionComplete(groups, index)) return;
    // Handing over used to fold the finished card, so it waited for focus and
    // attention to leave it first. It only ever opens the next card now — the
    // finished one keeps its place — so the moment the answers are in, the
    // next section unfolds, mid-typing included (Amrit, 1 Sep 2026).
    // A press in flight toward another card, or one that just landed there:
    // the click's own handler is about to open it. Opening a card above a
    // pointer that is still mid-gesture shifts the page and the click misses,
    // so the hand-over waits the press out (Akshay, 31 Aug 2026).
    // Held is postponed, not dropped: passes only run when something in the
    // form changes, and the passes a click triggers all land inside its own
    // attention window. Without a retry the last pass of the burst is a held
    // one and the hand-over simply never happens — ticking campuses left
    // Final Details PENDING until some unrelated click ran another pass
    // (Amrit, 1 Sep 2026).
    if (pressedSectionId && pressedSectionId !== activeSectionId) {
      scheduleStepRetry();
      return;
    }
    if (attentionSectionId && SECTION_BOX_IDS[attentionSectionId] && Date.now() - attentionAt < ATTENTION_CLICK_MS) {
      scheduleStepRetry();
      return;
    }
    setActiveSection(next);
  }
  // Single-flight: a burst of held passes buys one retry, timed to land just
  // after the attention window shuts. If the visitor is still mid-gesture
  // then, that pass is held again and buys the next retry.
  var stepRetryQueued = false;
  function scheduleStepRetry() {
    if (stepRetryQueued) return;
    stepRetryQueued = true;
    setTimeout(function () {
      stepRetryQueued = false;
      scheduleSectionEval();
    }, ATTENTION_CLICK_MS + 30);
  }
  // Read off the card attributes the last pass wrote, so the Enter handler
  // does not recompute the groups on every keystroke.
  function stepFormReady() {
    for (var i = 0; i < SECTION_DEFS.length; i++) {
      var def = SECTION_DEFS[i];
      if (!SECTION_BOX_IDS[def.id]) continue;
      var box = sectionBoxes[def.id];
      // A card HubSpot has not rendered yet is not evidence of anything, and
      // the safe reading of "not sure" is "not ready": Enter blurs instead of
      // submitting, which costs a keystroke rather than a bad submission.
      if (!box) return false;
      if (box.el.classList.contains("contour-section-box--empty")) continue;
      if (box.el.getAttribute("data-contour-complete") !== "1") return false;
    }
    return true;
  }
  // The summary slot carries one of two things: a row of answers, or a single
  // state word. They are set differently — the word small and hard against the
  // far edge of the band — so the attribute that tells them apart is written
  // here with the text rather than alongside it. Preferred Campuses lost its
  // PENDING tag to exactly that drift: the branch for a card with no fields
  // yet wrote the word and not the mark (Angad, 24 Aug 2026).
  function setStepSummary(box, text) {
    if (box.summary.textContent !== text) box.summary.textContent = text;
    var word = text === STEP_PENDING_LABEL ? "1" : null;
    if ((box.el.getAttribute("data-contour-pending") || null) === word) return;
    if (word) box.el.setAttribute("data-contour-pending", word); else box.el.removeAttribute("data-contour-pending");
  }
  // Accurate here in a way it would not be on the submit button: a locked
  // header really does nothing at all when pressed.
  function setStepHeaderDisabled(box, disabled) {
    var flag = disabled ? "true" : null;
    if ((box.header.getAttribute("aria-disabled") || null) === flag) return;
    if (flag) box.header.setAttribute("aria-disabled", flag); else box.header.removeAttribute("aria-disabled");
  }
  function applyStepSectionStates(groups) {
    var heightChanged = false;
    seedStepVisits(groups);
    refreshSectionUnlocks(groups);
    refreshActiveSection(groups);
    /* Being open is what "seen" means, so it is recorded here and the locks
       are worked out again over it. Marking the visit at the end of the pass
       instead left the cards below waiting a whole event for their turn: a
       card that arrives already complete — the waitlist one — unlocked nothing
       until some unrelated click ran another pass, so Preferred Campuses and
       Final Details sat there saying PENDING with nothing standing in their
       way (Angad, 24 Aug 2026). */
    if (activeSectionId) sectionVisited[activeSectionId] = true;
    // The pass below only ever opens cards now: the card whose turn it is
    // joins the open set and stays there — moving on, clicking outside the
    // form, blurring, none of it folds anything. Until the visitor has done
    // something deliberate the set is rebuilt each pass, so a restored draft
    // or a pre-fill lands with completed sections folded to their summaries
    // and the cards still needing answers open (Amrit, 1 Sep 2026).
    if (!stepUserActed) stepEverOpened = {};
    if (activeSectionId && !sectionBoxManualCollapsed[activeSectionId]) stepEverOpened[activeSectionId] = true;
    refreshSectionUnlocks(groups);
    refreshStepReport();
    SECTION_DEFS.forEach(function (def, index) {
      var box = sectionBoxes[def.id];
      if (!box) return;
      var nodes = groups[index];
      var locked = !sectionUnlocked[def.id];
      var empty = !groupHasVisibleField(nodes);
      if (!locked && !empty && !stepWasEligible[def.id]) {
        stepWasEligible[def.id] = true;
        if (stepUserActed && !sectionBoxManualCollapsed[def.id]) stepEverOpened[def.id] = true;
      }
      // A locked card is a header and nothing else, so it can stand before
      // HubSpot has anything visible inside it — Preferred Campuses holds no
      // visible option until a program with campuses is picked, and hiding it
      // until then would undercount the form by a card, which is the one
      // thing the stepper exists to get right. If its turn comes and it still
      // has nothing to ask, it hides itself as it always did.
      box.el.classList.toggle("contour-section-box--empty", empty && !locked);
      box.el.classList.toggle(STEP_LOCKED_CLASS, locked);
      // Ahead of the empty branch: a locked card with no fields yet is still
      // shown, and a grey bar with no name on it is not a step.
      var title = sectionTitle(def) || "";
      if (box.title.textContent !== title) box.title.textContent = title;
      if (empty) {
        setStepSummary(box, STEP_PENDING_LABEL);
        box.el.classList.toggle(STEP_FLAGGED_CLASS, false);
        box.header.classList.toggle("contour-section-box__header--togglable", false);
        if (setSectionBoxCollapsed(def.id, true)) heightChanged = true;
        if (box.header.tabIndex !== -1) box.header.tabIndex = -1;
        setStepHeaderDisabled(box, true);
        return;
      }
      // Every text and attribute write here is guarded by a changed-check:
      // this runs from a MutationObserver over the same subtree, and an
      // identical rewrite still counts as a mutation.
      var complete = groupComplete(nodes);
      var completeAttr = complete ? "1" : "0";
      if (box.el.getAttribute("data-contour-complete") !== completeAttr) box.el.setAttribute("data-contour-complete", completeAttr);
      // The mark comes off the moment the card is put right, without waiting
      // for another submit attempt to tell it so.
      if (complete) delete sectionFlagged[def.id];
      var open = !locked && !sectionBoxManualCollapsed[def.id] && !!(sectionBoxManualOpen[def.id] || stepEverOpened[def.id]);
      // Two ways a card earns the band. A submit attempt naming fields inside
      // it, which is the report's doing; or — at any time, submit or no — the
      // card folding away with a message already on screen inside it. The
      // second is knowledge the form has anyway, and without it a rejected
      // answer folded behind the same quiet ring as a card nobody had reached,
      // so a known problem left the screen unmarked (Angad, 24 Aug 2026). The
      // open card is left alone: its message is right there under the field,
      // and reddening the band someone is working under says nothing new.
      var flagged = !!sectionFlagged[def.id] || !open && !locked && groupHasVisibleError(nodes);
      box.el.classList.toggle(STEP_FLAGGED_CLASS, flagged);
      // Any unlocked card answers its header now — fold or reopen — so the
      // pointer changes over all of them; only locked cards stay inert.
      box.header.classList.toggle("contour-section-box__header--togglable", !locked);
      // A pending card has no answers to summarise, so the slot carries its
      // state instead — a bare title on a bare band read as broken rather
      // than as waiting (Angad, 23 Aug).
      var summaryText = locked ? STEP_PENDING_LABEL : sectionBoxSummary(def);
      // An unlocked card folded before it is finished is still pending; its
      // partial answers show if it has any, the label if it has none.
      if (!locked && !complete && !summaryText) summaryText = STEP_PENDING_LABEL;
      setStepSummary(box, summaryText);
      if (setSectionBoxCollapsed(def.id, !open)) heightChanged = true;
      // setSectionBoxCollapsed puts every folded header in the tab order as
      // the way back into its card. A locked one is not a way into anything.
      if (locked && box.header.tabIndex !== -1) box.header.tabIndex = -1;
      setStepHeaderDisabled(box, locked);
    });
    return heightChanged;
  }
  function updateSectionBoxStates(groups) {
    if (!sectionBoxesEnabled()) return;
    if (stepModeEnabled()) {
      var openBefore = activeSectionId;
      var pressed = stepPressAnchor;
      stepPressAnchor = null;
      // No press to anchor on: hold the open card's header instead. The
      // generic anchor guess lands on the card that is about to fold, and an
      // anchor that folds is a hand-over where the whole page lurches up by
      // the folded card's height.
      var autoAnchor = null;
      if (!pressed && openBefore && sectionBoxes[openBefore] && sectionBoxes[openBefore].header.getBoundingClientRect) {
        autoAnchor = {
          el: sectionBoxes[openBefore].header,
          top: sectionBoxes[openBefore].header.getBoundingClientRect().top
        };
      }
      withScrollAnchor(function () {
        return applyStepSectionStates(groups);
      }, pressed || autoAnchor);
      updateSubmitReveal(groups);
      return;
    }
    var startedFlags = SECTION_DEFS.map(function (def, index) {
      return revealedSections[def.id] && groupStarted(groups[index]);
    });
    withScrollAnchor(function () {
      return applySectionBoxStates(groups, startedFlags);
    });
    updateSubmitReveal(groups);
  }
  function applySectionBoxStates(groups, startedFlags) {
    var heightChanged = false;
    SECTION_DEFS.forEach(function (def, index) {
      var box = sectionBoxes[def.id];
      if (!box) return;
      var nodes = groups[index];
      var empty = !groupHasVisibleField(nodes);
      // Own class rather than setNodeSectionHidden: that helper's bookkeeping
      // belongs to the reveal system, and an empty card is a styling matter.
      box.el.classList.toggle("contour-section-box--empty", empty);
      if (empty) return;
      // Text and attribute writes are all guarded by a changed-check: this
      // runs from a MutationObserver over the same subtree, and identical
      // rewrites still count as mutations — the eval would chase its own
      // tail every tick.
      var title = sectionTitle(def) || "";
      if (box.title.textContent !== title) box.title.textContent = title;
      var complete = groupComplete(nodes);
      var completeAttr = complete ? "1" : "0";
      if (box.el.getAttribute("data-contour-complete") !== completeAttr) box.el.setAttribute("data-contour-complete", completeAttr);
      box.header.classList.toggle("contour-section-box__header--togglable", true);
      if (!complete) {
        // A half-answered card stays open by default, but a deliberate fold
        // is the visitor's and holds (Amrit, 1 Sep 2026).
        if (setSectionBoxCollapsed(def.id, !!sectionBoxManualCollapsed[def.id])) heightChanged = true;
        return;
      }
      var summaryText = sectionBoxSummary(def);
      if (box.summary.textContent !== summaryText) box.summary.textContent = summaryText;
      var collapsed;
      if (sectionBoxManualCollapsed[def.id]) collapsed = true;
      else if (sectionBoxManualOpen[def.id]) collapsed = false;
      // Auto-collapse removed (Amrit, 1 Sep 2026): a finished card holds its
      // place — moving to the next section, clicking outside the form, even
      // Finishing Up completing — until the visitor folds it from the header
      // themselves.
      else collapsed = false;
      if (setSectionBoxCollapsed(def.id, collapsed)) heightChanged = true;
    });
    return heightChanged;
  }
  // The submit button is the last step of the cascade: it stays off the page
  // until every boxed section reads complete — the consent tick is what
  // finally brings it in. Reveal-once, like sections: un-ticking consent
  // afterwards never yanks the button back out.
  var submitRevealed = false;
  function allBoxedSectionsComplete(groups) {
    return SECTION_DEFS.every(function (def, index) {
      if (!SECTION_BOX_IDS[def.id]) return true;
      if (!groupHasVisibleField(groups[index])) return true;
      return groupComplete(groups[index]);
    });
  }
  function updateSubmitReveal(groups) {
    var node = formRoot.querySelector(".hs_submit") || formRoot.querySelector(".hs-submit");
    if (!node) return;
    if (stepModeEnabled()) {
      // The button is on the page from the start — the whole point of showing
      // every card is that the end of the form is visible, and a CTA that
      // appears out of nowhere puts it back out of sight. It wears a muted
      // style until the form is ready, and stays clickable while it does:
      // runSubmitGate takes the locks off and names every missing field as a
      // jump link, which is worth far more than a dead button (Amrit, 23 Aug).
      node.classList.remove("contour-submit-pending");
      var button = node.querySelector(".hs-button");
      if (!button) return;
      // Muted, but deliberately not aria-disabled: the click does something
      // useful — it takes the locks off and names every missing field as a
      // jump link. Announcing "disabled" would tell a screen reader not to
      // press the one control that would explain what is left.
      button.classList.toggle("contour-submit--waiting", !allBoxedSectionsComplete(groups));
      return;
    }
    if (!featureEnabled("progressiveSections") || !sectionBoxesEnabled() || isInternalMode()) {
      node.classList.remove("contour-submit-pending");
      return;
    }
    if (!submitRevealed && allBoxedSectionsComplete(groups)) submitRevealed = true;
    if (!submitRevealed) {
      // Re-applied every pass: a HubSpot re-render rebuilds this node bare.
      node.classList.add("contour-submit-pending");
      return;
    }
    if (!node.classList.contains("contour-submit-pending")) return;
    node.classList.remove("contour-submit-pending");
    playReveal(node);
  }
  function playFormEntrance() {
    if (!formRoot || prefersReducedMotion()) return;
    formRoot.classList.add("contour-form-enter");
    setTimeout(function () {
      formRoot.classList.remove("contour-form-enter");
    }, 900);
  }
  /* =========================================================
     ACCESSIBILITY — invalid fields announce themselves
     -----------------------------------------------------------
     Every error list on the form carries role="alert", so the message is read
     out when it appears, but nothing tied the message to the field. A screen
     reader landing on the box afterwards had no way to know it was rejected
     or why.
     ========================================================= */
  var ariaErrorSeq = 0;
  var ARIA_OWNED_ATTR = "data-contour-describes";
  function syncFieldErrorAria() {
    if (!formRoot) return;
    Array.prototype.forEach.call(formRoot.querySelectorAll("." + FIELD_WRAPPER_CLASS), function (wrap) {
      var shown = null;
      Array.prototype.forEach.call(wrap.querySelectorAll(".hs-error-msgs"), function (list) {
        if (!shown && list.style.display !== "none") shown = list;
      });
      if (shown && !shown.id) shown.id = "contour-error-" + ++ariaErrorSeq;
      Array.prototype.forEach.call(wrap.querySelectorAll("input[name], select[name], textarea[name], input[type='tel']"), function (control) {
        if (control.type === "hidden") return;
        var owned = control.getAttribute(ARIA_OWNED_ATTR);
        if (shown) {
          control.setAttribute("aria-invalid", "true");
          if (owned !== shown.id) {
            control.setAttribute("aria-describedby", shown.id);
            control.setAttribute(ARIA_OWNED_ATTR, shown.id);
          }
          return;
        }
        control.removeAttribute("aria-invalid");
        // Only ever removes the pointer this file put there.
        if (owned) {
          if (control.getAttribute("aria-describedby") === owned) control.removeAttribute("aria-describedby");
          control.removeAttribute(ARIA_OWNED_ATTR);
        }
      });
    });
  }
  // A greyed-out field with no explanation reads as broken. Program Interest
  // already says what it is waiting for; Year Level and Current School said
  // nothing at all.
  function setDisabledHint(fieldEl, text) {
    var wrap = fieldEl ? fieldWrapper(fieldEl) : null;
    if (!wrap) return;
    var hint = wrap.querySelector(".contour-disabled-hint");
    if (!text) {
      if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
      return;
    }
    if (!hint) {
      hint = document.createElement("div");
      hint.className = "hs-field-desc contour-disabled-hint";
      wrap.appendChild(hint);
    }
    if (hint.textContent !== text) hint.textContent = text;
  }
  function isFieldWrapVisible(fieldWrap) {
    return isElementVisible(fieldWrap);
  }
  function schoolFieldSatisfied() {
    var input = q(FIELD_SELECTORS.schoolText);
    return !!input && input.value.trim() !== "";
  }
  function anyProgramInterestOptionEligible() {
    return qAll(FIELD_SELECTORS.programInterest).some(function (opt) {
      return !opt.disabled;
    });
  }
  function enforceFieldRequiredValidation(fieldSelectorKey, errorText, errorClass, isFieldRelevantFn, isFieldSatisfiedFn) {
    var options = qAll(FIELD_SELECTORS[fieldSelectorKey]);
    if (options.length === 0) return;
    var fieldWrap = fieldWrapper(options[0]);
    if (!fieldWrap) return;
    if (hasNativeRequiredMark(fieldWrap)) return;
    function defaultSatisfied() {
      return qAll(FIELD_SELECTORS[fieldSelectorKey]).some(function (opt) {
        return opt.checked;
      });
    }
    var isSatisfied = isFieldSatisfiedFn || defaultSatisfied;
    function isValid() {
      return !isFieldRelevantFn(fieldWrap) || isSatisfied();
    }
    var errorList = document.createElement("ul");
    errorList.className = "no-list hs-error-msgs inputs-list " + errorClass;
    errorList.setAttribute("role", "alert");
    hideErrorList(errorList);
    var errorItem = document.createElement("li");
    var errorLabel = document.createElement("label");
    errorLabel.className = "hs-error-msg hs-main-font-element";
    errorLabel.textContent = errorText;
    errorItem.appendChild(errorLabel);
    errorList.appendChild(errorItem);
    fieldWrap.appendChild(errorList);
    function showError() {
      showErrorList(errorList);
      reportFieldError(fieldWrap, focusTargetIn(fieldWrap));
    }
    function clearError() {
      hideErrorList(errorList);
    }
    options.forEach(function (opt) {
      opt.addEventListener("change", function () {
        if (isValid()) clearError();
      });
      opt.addEventListener("input", function () {
        if (isValid()) clearError();
      });
    });
    registerSubmitValidator({
      isValid: isValid,
      showError: showError,
      anchor: function () {
        return fieldWrap;
      }
    });
    return {
      isValid: isValid,
      showError: showError,
      clearError: clearError
    };
  }
  // A prefill visit may submit with no new subjects at all (Faraz, 31 Aug
  // 2026): the held ticks satisfy the required check and the student gets
  // their campus, school and phone updates through. The additional-subject
  // gate that briefly lived here was removed on that call.
  // A program backed by a held subject cannot be deselected: the trial or
  // enrolment it stands for keeps existing whatever this form says, and a
  // dropped card would overwrite program_interest into disagreeing with the
  // record (Amrit, 31 Aug 2026). The card snaps back and a note under the
  // cards says why; removals stay an ops action via the email reply.
  //
  // Only a still-eligible program snaps back. evaluateProgramInterestOptions
  // unchecks programs the location/year/intake pair rules out, and re-ticking
  // those would fight it forever, so an eligibility uncheck is let stand.
  function enforceHeldProgramLock() {
    var options = qAll(FIELD_SELECTORS.programInterest);
    if (options.length === 0) return;
    var fieldWrap = fieldWrapper(options[0]);
    var note = null;
    var noteTimer = null;
    function heldStatusFor(programValue) {
      if (prefetchedTrialSubjectCodes.length === 0 && prefetchedEnrolledSubjectCodes.length === 0) return null;
      var status = null;
      qAll(FIELD_SELECTORS.interestedSubjects).forEach(function (opt) {
        var classification = getClassification(opt);
        if (classification.program !== programValue || !classification.code) return;
        if (prefetchedEnrolledSubjectCodes.indexOf(classification.code) !== -1) status = "enrolled in";
        else if (!status && prefetchedTrialSubjectCodes.indexOf(classification.code) !== -1) status = "trialing";
      });
      return status;
    }
    function showNote(programValue, status) {
      if (!fieldWrap) return;
      if (!note) {
        note = document.createElement("div");
        note.className = "contour-program-held-note";
        note.setAttribute("role", "status");
        note.style.cssText = "margin: 8px 4px 0; font-size: 13px; font-weight: 600; color: #0C3166;";
        fieldWrap.appendChild(note);
      }
      var name = PROGRAM_DISPLAY_NAMES[programValue] || programValue;
      note.textContent = "You are already " + status + " a " + name + " subject, so this program stays selected.";
      note.style.removeProperty("display");
      if (noteTimer) clearTimeout(noteTimer);
      noteTimer = setTimeout(function () {
        note.style.display = "none";
      }, 6000);
    }
    options.forEach(function (opt) {
      opt.addEventListener("change", function () {
        if (opt.checked) return;
        var status = heldStatusFor(opt.value);
        if (!status) return;
        var location = getValue(FIELD_SELECTORS.location);
        var yearLevel = getValue(FIELD_SELECTORS.yearLevel);
        var intakeYear = getValue(FIELD_SELECTORS.intakeYear);
        if (!location || !yearLevel || !intakeYear || !isProgramEligibleFromSubjects(opt.value, location, yearLevel, intakeYear)) return;
        var programValue = opt.value;
        // HubSpot's own handler for this same click settles after this
        // listener and would flip the tick straight back off, so the re-tick
        // waits until the event has fully run its course.
        setTimeout(function () {
          var fresh = qAll(FIELD_SELECTORS.programInterest).filter(function (o) {
            return o.value === programValue;
          })[0] || opt;
          if (!fresh.checked) setCheckboxChecked(fresh, true);
        }, 0);
        showNote(programValue, status);
      });
    });
  }
  // Every selected program card must be backed by at least one selected
  // subject from that program, otherwise submission is blocked (Amitav,
  // 16 Aug 2026): picking Education + MedPrep but only a UCAT subject used
  // to submit with an empty Education signup.
  var PROGRAM_DISPLAY_NAMES = {
    Education: "High School Tutoring",
    TestPrep: "Selective & Scholarship School Entry",
    MedPrep: "Med School Entry"
  };
  function enforceProgramSubjectCoverageValidation() {
    var subjectOptions = qAll(FIELD_SELECTORS.interestedSubjects);
    if (subjectOptions.length === 0) return;
    // The error renders as a single line under the program cards (brand
    // section), not inside the subjects list (Amitav's request).
    var programOptions = qAll(FIELD_SELECTORS.programInterest);
    if (programOptions.length === 0) return;
    var fieldWrap = fieldWrapper(programOptions[0]);
    if (!fieldWrap) return;
    function missingPrograms() {
      var selectedPrograms = getCheckedValues(FIELD_SELECTORS.programInterest);
      if (selectedPrograms.length === 0) return [];
      var covered = {};
      qAll(FIELD_SELECTORS.interestedSubjects + ":checked").forEach(function (opt) {
        var program = getClassification(opt).program;
        if (program) covered[program] = true;
      });
      return selectedPrograms.filter(function (programValue) {
        return !covered[programValue];
      });
    }
    function isValid() {
      return missingPrograms().length === 0;
    }
    var errorList = document.createElement("ul");
    errorList.className = "no-list hs-error-msgs inputs-list contour-program-coverage-error";
    errorList.setAttribute("role", "alert");
    hideErrorList(errorList);
    var errorItem = document.createElement("li");
    var errorLabel = document.createElement("label");
    errorLabel.className = "hs-error-msg hs-main-font-element";
    errorItem.appendChild(errorLabel);
    errorList.appendChild(errorItem);
    fieldWrap.appendChild(errorList);
    function showError() {
      var names = missingPrograms().map(function (programValue) {
        return PROGRAM_DISPLAY_NAMES[programValue] || programValue;
      });
      errorLabel.textContent = "Please select a " + names.join(" and ") + " subject, or deselect the program.";
      showErrorList(errorList);
      reportFieldError(fieldWrap, focusTargetIn(fieldWrap));
    }
    function clearError() {
      hideErrorList(errorList);
    }
    qAll(FIELD_SELECTORS.interestedSubjects).concat(qAll(FIELD_SELECTORS.programInterest)).forEach(function (opt) {
      opt.addEventListener("change", function () {
        if (isValid()) clearError();
      });
    });
    registerSubmitValidator({
      isValid: isValid,
      showError: showError,
      anchor: function () {
        return fieldWrap;
      }
    });
  }
  /* =========================================================
     CONTACT FIELD FORMAT VALIDATION
     -----------------------------------------------------------
     The form collects up to four contact points: the guardian's email and
     phone (always on the page, relabelled "Your ..." on the student flow)
     and the student's email and phone, which only exist inside the Contact
     Type dependent group. HubSpot's own validation only checks that a
     required field is non-empty, so whether what was typed is shaped like an
     address or a number is checked here. The four name fields (guardian and
     student, first and last) are held to the same standard: no digits, and
     not whitespace passed off as an answer.

     student_phone_number is deliberately not in the list below:
     enforceStudentPhoneValidation() already checks it against the custom
     widget's dial code, and a second validator would stack a second error
     message under the same field.
     ========================================================= */
  var EMAIL_PATTERN = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
  // Anything a real number can be written with. Digit count is bounded by the
  // same constants as the student phone widget, so the two phone fields agree
  // on what counts as a number.
  var PHONE_ALLOWED_CHARS = /^[\d\s+().-]+$/;
  // Names may not carry digits, and a value of nothing but whitespace reads as
  // filled to HubSpot's required check, so both are rejected here. A truly
  // empty box stays HubSpot's required error to report.
  /* Anything that is not a letter, a space, or the punctuation real names
     carry: O'Brien, Anne-Marie, D'Souza, St. John. Accented and non-Latin
     letters are letters — \u00C0 up covers the Latin supplement and beyond, so
     José and Nguyễn are names and "a@g.com" pasted into a name box is not
     (Amrit, 25 Aug 2026). Digits were the only thing caught before. */
  var NAME_DIGIT_PATTERN = /[^A-Za-z\u00C0-\u024F\u0370-\uFFFF '.\u2019-]/;
  var NAME_MESSAGE = "Please use letters only \u2014 no numbers or symbols.";
  var CONTACT_FORMAT_FIELDS = [
    {
      selector: FIELD_SELECTORS.firstName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-firstname-error"
    },
    {
      selector: FIELD_SELECTORS.lastName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-lastname-error"
    },
    {
      selector: FIELD_SELECTORS.studentFirstName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-student-firstname-error"
    },
    {
      selector: FIELD_SELECTORS.studentLastName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-student-lastname-error"
    },
    {
      selector: FIELD_SELECTORS.emailTemp,
      kind: "email",
      message: "Please enter a valid email address.",
      errorClass: "contour-email-temp-error"
    },
    {
      selector: FIELD_SELECTORS.studentEmail,
      kind: "email",
      message: "Please enter a valid email address.",
      errorClass: "contour-student-email-error"
    },
    {
      selector: FIELD_SELECTORS.guardianPhone,
      kind: "phone",
      message: "Please enter a valid phone number.",
      errorClass: "contour-phone-error"
    },
    {
      selector: FIELD_SELECTORS.addGuardianFirstName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-add-guardian-firstname-error"
    },
    {
      selector: FIELD_SELECTORS.addGuardianLastName,
      kind: "name",
      message: NAME_MESSAGE,
      errorClass: "contour-add-guardian-lastname-error"
    },
    {
      selector: FIELD_SELECTORS.addGuardianEmail,
      kind: "email",
      message: "Please enter a valid email address.",
      errorClass: "contour-add-guardian-email-error"
    }
  ];
  var CONTACT_FORMAT_BOUND_ATTR = "data-contour-format-check";
  var CONTACT_FORMAT_TOUCHED_ATTR = "data-contour-format-touched";
  var contactFormatSubmitGates = {};
  // HubSpot's intl-phone widget — used by the guardian "phone" field, the only
  // one carrying useCountryCodeSelect — renders three siblings: a country
  // <select>, the visible <input type="tel"> the user types into, and a hidden
  // input that carries the field name. Matching on [name] therefore lands on an
  // element that never receives focus, so blur never fires. Resolve the visible
  // sibling instead; the dial code lives on the select, so what is typed in the
  // box is the national number on its own.
  function typableInput(input) {
    if (!input) return input;
    // The visible box is ours now, so anything that wants to blur, mark or
    // report on this field has to be pointed at that rather than at the
    // widget's own, which is off the screen.
    var group = input.closest(".hs-fieldtype-intl-phone, .contour-intl-phone");
    var proxy = group && group.querySelector("." + PHONE_PROXY_CLASS);
    if (proxy) return proxy;
    if (input.type !== "hidden") return input;
    return (group && group.querySelector('input[type="tel"]')) || input;
  }
  function contourErrorList(input, errorClass) {
    var wrapper = fieldWrapper(input) || input.parentElement;
    return wrapper ? wrapper.querySelector("." + errorClass) : null;
  }
  // Rendered in HubSpot's own error markup so it sits where a native message
  // would, and inherits the form's error styling untouched.
  function ensureContourError(input, errorClass, message) {
    var existing = contourErrorList(input, errorClass);
    if (existing) return existing;
    var wrapper = fieldWrapper(input) || input.parentElement;
    if (!wrapper) return null;
    var errorList = document.createElement("ul");
    errorList.className = "no-list hs-error-msgs inputs-list " + errorClass;
    errorList.setAttribute("role", "alert");
    hideErrorList(errorList);
    var errorItem = document.createElement("li");
    var errorLabel = document.createElement("label");
    errorLabel.className = "hs-error-msg hs-main-font-element";
    errorLabel.textContent = message;
    errorItem.appendChild(errorLabel);
    errorList.appendChild(errorItem);
    wrapper.appendChild(errorList);
    return errorList;
  }
  function showContourError(input, errorClass) {
    input.classList.add("invalid", "error");
    var list = contourErrorList(input, errorClass);
    showErrorList(list);
  }
  function clearContourError(input, errorClass) {
    var list = contourErrorList(input, errorClass);
    hideErrorList(list);
    // Student Email carries two checks (format, and not the guardian's), and
    // HubSpot adds its own, so the red state only comes off the box once none
    // of them is showing.
    var wrapper = fieldWrapper(input) || input.parentElement;
    var stillShowing = wrapper && Array.prototype.some.call(wrapper.querySelectorAll(".hs-error-msgs"), function (el) {
      return el.style.display !== "none";
    });
    if (!stillShowing) input.classList.remove("invalid", "error");
  }
  // What was actually typed, with the country code taken off. HubSpot's widget
  // seeds the box with the dial code as soon as a country is picked, so counting
  // every digit reads a freshly opened "+91" as a two-digit phone number. The
  // longest matching code wins, so a shorter one that is a prefix of the real
  // one is never mistaken for it.
  function phoneNationalDigits(value) {
    var digits = value.replace(/\D/g, "");
    if (value.charAt(0) !== "+") return digits;
    var dial = "";
    for (var i = 0; i < PHONE_DIAL_CODES.length; i++) {
      var code = PHONE_DIAL_CODES[i][0];
      if (code.length > dial.length && digits.indexOf(code) === 0) dial = code;
    }
    return digits.slice(dial.length);
  }
  /* The generic pattern accepts anything shaped like an address, so
     "angad@gamil.asdai.com" sails through it (Angad, 25 Aug 2026). Two layers
     answer that, and which layer a rule belongs in matters more than the rules
     themselves.

     Blocking is structure only — things that cannot be an address whoever owns
     the domain. No domain lookups: half the students sign up on a school
     address (edu.vic.edu.au, catholic.edu.au, a one-school domain nobody has
     heard of), and any list of "real" domains turns those away. A network
     check is worse still, since it fails whoever is behind a captive portal or
     a slow DNS.

     The typo layer never blocks. It only recognises a handful of consumer
     domains and only within one edit of them, which is far enough to catch
     gamil/gmial/hotmial and nowhere near far enough to reach a school domain —
     and it offers the correction rather than refusing the address, so being
     wrong about it costs a glance. */
  var EMAIL_TYPO_DOMAINS = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "yahoo.com.au", "icloud.com", "bigpond.com", "live.com", "me.com", "optusnet.com.au"];
  // Real domains that happen to sit one edit from one of the above. mail.com
  // is a live mail host and one insertion from gmail.com, so without this it
  // would be told it meant something else every time.
  var EMAIL_TYPO_EXEMPT = ["mail.com", "email.com", "gmx.com", "aol.com", "live.com.au", "yahoo.co.uk", "me.com.au"];
  function emailStructureIsValid(value) {
    if (!EMAIL_PATTERN.test(value)) return false;
    var at = value.lastIndexOf("@");
    if (at < 1) return false;
    var domain = value.slice(at + 1).toLowerCase();
    if (domain.indexOf("..") !== -1) return false;
    var labels = domain.split(".");
    // A domain with no dot cannot be reached from outside its own network, and
    // nobody signing up here has one.
    if (labels.length < 2) return false;
    for (var i = 0; i < labels.length; i++) {
      var label = labels[i];
      if (label === "") return false;
      if (label.charAt(0) === "-" || label.charAt(label.length - 1) === "-") return false;
    }
    // The last label is the public suffix: letters only, at least two of them.
    return /^[a-z]{2,}$/.test(labels[labels.length - 1]);
  }
  /* One edit away, counting a swap of two neighbours as one. Plain edit
     distance calls a swap two changes, which would miss the whole family this
     is for — gamil for gmail, gmial, hotmial, yahho are all neighbours in the
     wrong order, and they are the typos people actually make. */
  function withinOneEdit(a, b) {
    if (a === b) return false;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > 1) return false;
    if (la === lb) {
      var diff = [];
      for (var i = 0; i < la; i++) {
        if (a.charAt(i) !== b.charAt(i)) {
          diff.push(i);
          if (diff.length > 2) return false;
        }
      }
      if (diff.length === 1) return true;
      // Two differences are only forgiven when they are the same two letters
      // the other way round, and adjacent.
      if (diff.length !== 2 || diff[1] !== diff[0] + 1) return false;
      return a.charAt(diff[0]) === b.charAt(diff[1]) && a.charAt(diff[1]) === b.charAt(diff[0]);
    }
    // One longer than the other: the extra character has to be the only thing
    // between them.
    var longer = la > lb ? a : b;
    var shorter = la > lb ? b : a;
    for (var j = 0; j < shorter.length; j++) {
      if (longer.charAt(j) === shorter.charAt(j)) continue;
      return longer.slice(j + 1) === shorter.slice(j);
    }
    return true;
  }
  /* The other half of the same idea, for the slip one edit cannot reach:
     gmail.asdkas.com, gmail.subdomain.com. Nobody's mailbox is at gmail
     under someone else's domain, so when a known provider's name turns up as
     the first label of a domain that is not theirs, the address they meant is
     the provider's own (Amrit, 25 Aug 2026).

     Only the first label, and only these providers. "mail.myschool.edu.au" is
     ordinary and untouched, because "mail" is not one of these names; and a
     domain that genuinely is the provider's — yahoo.com.au — is on the known
     list already and never reaches here. */
  function emailProviderMisplaced(domain) {
    var first = domain.split(".")[0];
    if (!first) return null;
    for (var i = 0; i < EMAIL_TYPO_DOMAINS.length; i++) {
      var known = EMAIL_TYPO_DOMAINS[i];
      if (known === domain) return null;
      if (known.split(".")[0] === first) return known;
    }
    return null;
  }
  function emailDomainSuggestion(value) {
    var at = value.lastIndexOf("@");
    if (at < 1) return null;
    var domain = value.slice(at + 1).toLowerCase();
    if (EMAIL_TYPO_EXEMPT.indexOf(domain) !== -1) return null;
    if (EMAIL_TYPO_DOMAINS.indexOf(domain) !== -1) return null;
    for (var i = 0; i < EMAIL_TYPO_DOMAINS.length; i++) {
      if (withinOneEdit(domain, EMAIL_TYPO_DOMAINS[i])) return value.slice(0, at + 1) + EMAIL_TYPO_DOMAINS[i];
    }
    var misplaced = emailProviderMisplaced(domain);
    if (misplaced) return value.slice(0, at + 1) + misplaced;
    return null;
  }
  function contactFormatIsValid(config, input) {
    var raw = input.value || "";
    var value = raw.trim();
    // Whitespace-only satisfies HubSpot's required check, so a name of nothing
    // but spaces has to be caught here; only a truly empty box is left to it.
    if (config.kind === "name") {
      if (value === "") return raw === "";
      return !NAME_DIGIT_PATTERN.test(value);
    }
    // Blank is HubSpot's own required error to report, not ours.
    if (value === "") return true;
    if (config.kind === "email") return emailStructureIsValid(value);
    if (!PHONE_ALLOWED_CHARS.test(value)) return false;
    var national = phoneNationalDigits(value);
    // Dial code and nothing else. HubSpot's own required error owns that state
    // — ours would stack a second line under it saying the same thing twice.
    if (national === "") return true;
    // The trunk zero is dropped before counting, as it is before composing:
    // "0412 345 678" is nine AU digits, not ten.
    return phoneNationalLengthOk(phoneGroupDial(input), national.replace(/^0+/, ""));
  }
  // HubSpot runs its own validation on the guardian phone box — required, its
  // own character rule, and an in-range check — and renders each in the same
  // .hs-error-msgs markup ours uses. Two red lines saying much the same thing
  // is worse than either alone, so when HubSpot has already spoken its message
  // wins and ours stays hidden. The student phone field never hits this: its
  // control is rebuilt here with the dial code seeded, so HubSpot has nothing
  // to say about it and studentPhoneState() is the only voice.
  function nativeErrorShowing(input) {
    var wrapper = fieldWrapper(input) || input.parentElement;
    if (!wrapper) return false;
    return Array.prototype.some.call(wrapper.querySelectorAll(".hs-error-msgs"), function (el) {
      return el.style.display !== "none" && el.className.indexOf("contour-") === -1 && el.textContent.trim() !== "";
    });
  }
  /* The typo note. Not an error: the address is structurally fine and may well
     be right, so it offers the correction and gets out of the way rather than
     refusing to let the form go. Shown on the way out of the box, taken back
     the moment the address changes or is put right. */
  var EMAIL_SUGGEST_CLASS = "contour-email-suggest";
  function emailSuggestionNode(input) {
    var wrap = fieldWrapper(input) || input.parentElement;
    return wrap ? wrap.querySelector("." + EMAIL_SUGGEST_CLASS) : null;
  }
  function clearEmailSuggestion(input) {
    var node = emailSuggestionNode(input);
    if (node && node.parentNode) node.parentNode.removeChild(node);
  }
  function refreshEmailSuggestion(input, allowShow) {
    if (!input) return;
    var suggestion = allowShow ? emailDomainSuggestion((input.value || "").trim()) : null;
    if (!suggestion) {
      clearEmailSuggestion(input);
      return;
    }
    var node = emailSuggestionNode(input);
    if (!node) {
      var wrap = fieldWrapper(input) || input.parentElement;
      if (!wrap) return;
      node = document.createElement("div");
      node.className = "hs-field-desc " + EMAIL_SUGGEST_CLASS;
      wrap.appendChild(node);
    }
    if (node.getAttribute("data-contour-suggestion") === suggestion) return;
    node.setAttribute("data-contour-suggestion", suggestion);
    node.textContent = "Did you mean ";
    var button = document.createElement("button");
    button.type = "button";
    button.className = EMAIL_SUGGEST_CLASS + "__fix";
    button.textContent = suggestion;
    button.addEventListener("click", function () {
      input.value = suggestion;
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      clearEmailSuggestion(input);
      try {
        input.focus();
      } catch (err) { }
    });
    node.appendChild(button);
    node.appendChild(document.createTextNode("?"));
  }
  /* =========================================================
     SCHOOL EMAIL NOTE (Molly Maslen's ask, Josh 9 Dec 2026)
     -----------------------------------------------------------
     Students who sign up on a school address lose the Learning Portal:
     school mail filters open the one time sign in link before the student
     does, so it shows as expired, and the address closes when they leave
     school. In our own contacts on 9 Dec: 9.1% of students were on a school
     address, they hard bounce 4x as often (4.25% vs 1.06%), 1,497 Portal
     accounts sat on one, and 45 tech ticket messages named it as the cause.

     So the student's own email box carries a quiet note, and an address that
     looks like a school one gets a one line nudge with two text actions, in
     the typo hint's voice. It NEVER blocks: about one in eleven real sign ups
     use a school address, and some families have no other. Only the
     student's box: "Your Email" on the Student path, "Student Email" on the
     Guardian path. A parent's work address is none of our business.

     The rules are patterns, not a list of schools: edu and ac domains, the
     state systems, student subdomains, and the few school domains with no
     edu in them that turned up in our own students (3yg README). A wrong
     guess costs a glance, never a sign up. */
  var SCHOOL_EMAIL_SUFFIX = /(^|\.)(edu(\.[a-z]{2})?|ac\.[a-z]{2}|school\.nz|sch\.[a-z]{2}|k12\.[a-z]{2}\.us)$/;
  var SCHOOL_EMAIL_SYSTEMS = ["education.vic.gov.au", "education.nsw.gov.au", "det.nsw.edu.au", "eq.edu.au", "education.qld.gov.au",
    "education.wa.edu.au", "schools.sa.edu.au", "ed.act.edu.au", "education.tas.gov.au", "ntschools.net", "education.nt.gov.au"];
  var SCHOOL_EMAIL_LABEL = /^(students?|stu|std|learners?|pupils?)$/;
  var SCHOOL_EMAIL_DOMAINS = ["haileybury.com.au", "brisbanegrammar.com", "churchie.com.au", "carey.com.au", "amitystudent.com"];
  function isSchoolEmail(value) {
    value = String(value || "").trim().toLowerCase();
    var at = value.lastIndexOf("@");
    if (at < 1) return false;
    var domain = value.slice(at + 1);
    if (!domain || domain.indexOf(".") === -1) return false;
    if (SCHOOL_EMAIL_SUFFIX.test(domain)) return true;
    for (var i = 0; i < SCHOOL_EMAIL_SYSTEMS.length; i++) {
      var system = SCHOOL_EMAIL_SYSTEMS[i];
      if (domain === system || domain.slice(-(system.length + 1)) === "." + system) return true;
    }
    if (SCHOOL_EMAIL_DOMAINS.indexOf(domain) !== -1) return true;
    var labels = domain.split(".");
    for (var j = 0; j < labels.length - 2; j++) {
      if (SCHOOL_EMAIL_LABEL.test(labels[j])) return true;
    }
    return false;
  }
  var SCHOOL_NOTE_CLASS = "contour-email-note";
  var SCHOOL_WARN_CLASS = "contour-school-warn";
  var SCHOOL_KEPT_CLASS = "contour-school-kept";
  var SCHOOL_EMAIL_WORDS = {
    note: "Use a personal email (like Gmail or Outlook), not a school one, so you never lose access to the Learning Portal.",
    warn: "This looks like a school email. It may block sign in links.",
    change: "Use a personal email",
    keep: "Keep this email",
    kept: "We will use this email. Our team can update it for you later."
  };
  // The answer to "keep it" lives here, by field name, because HubSpot
  // re-renders its fields and anything stored on the node would go with it.
  var schoolEmailKept = {};
  var schoolEmailListening = false;
  function schoolEmailSelector() {
    return isGuardianContactType() ? FIELD_SELECTORS.studentEmail : FIELD_SELECTORS.emailTemp;
  }
  function schoolEmailTarget(input) {
    if (!input || input.type === "hidden" || input.readOnly || input.disabled) return false;
    // A pre-filled box is locked to the record: nothing to nudge about.
    if (input.classList && input.classList.contains("contour-prefill-locked")) return false;
    var current = q(schoolEmailSelector());
    return !!current && current === input;
  }
  function injectSchoolEmailStyles() {
    if (document.getElementById("contour-school-email-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-school-email-styles";
    var f = ".hs-form ";
    // The typo hint's own voice (see .contour-email-suggest): unboxed 13px
    // text, the way forward as a bold navy underlined text button, the other
    // choice quieter in the hint grey. No box, no icon, no new colour: a box
    // and a badge read as a pasted-in widget (Josh, 9 Dec).
    style.textContent = "" +
      f + "." + SCHOOL_NOTE_CLASS + " { margin: 6px 0 0; font-size: 13px; font-weight: 400; line-height: 1.5; color: #6b7280; }" +
      f + "." + SCHOOL_WARN_CLASS + ", " + f + "." + SCHOOL_KEPT_CLASS + " { margin: 6px 0 8px; font-size: 13px; line-height: 1.5; }" +
      // The line itself in the form's own error red, so it is not missed; the
      // two actions keep the typo hint's navy and grey (Josh 9 Dec 12:13).
      f + "." + SCHOOL_WARN_CLASS + " { color: #C8102E; }" +
      f + "." + SCHOOL_WARN_CLASS + "__text { margin: 0; font-weight: 500; }" +
      f + "." + SCHOOL_WARN_CLASS + "__actions { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 16px; margin-top: 2px; }" +
      f + "." + SCHOOL_WARN_CLASS + "__change, " + f + "." + SCHOOL_WARN_CLASS + "__keep { appearance: none; -webkit-appearance: none; border: 0; background: none; padding: 4px 0; margin: 0; font: inherit; text-align: left; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }" +
      f + "." + SCHOOL_WARN_CLASS + "__change { font-weight: 700; color: #0C3166; }" +
      f + "." + SCHOOL_WARN_CLASS + "__change:hover { color: #007AFF; }" +
      f + "." + SCHOOL_WARN_CLASS + "__keep { font-weight: 400; color: #6b7280; }" +
      f + "." + SCHOOL_WARN_CLASS + "__keep:hover { color: #0C3166; }" +
      f + "." + SCHOOL_WARN_CLASS + "__change:focus-visible, " + f + "." + SCHOOL_WARN_CLASS + "__keep:focus-visible { outline: 2px solid #007AFF; outline-offset: 2px; border-radius: 2px; }" +
      f + "." + SCHOOL_KEPT_CLASS + " { font-weight: 400; color: #6b7280; }";
    document.head.appendChild(style);
  }
  function schoolEmailParts(wrap) {
    return {
      note: wrap.querySelector("." + SCHOOL_NOTE_CLASS),
      shown: wrap.querySelector("." + SCHOOL_WARN_CLASS + ", ." + SCHOOL_KEPT_CLASS)
    };
  }
  function clearSchoolEmailWarning(wrap) {
    if (!wrap) return;
    var parts = schoolEmailParts(wrap);
    if (parts.shown && parts.shown.parentNode) parts.shown.parentNode.removeChild(parts.shown);
    if (parts.note && parts.note.style.display) parts.note.style.display = "";
  }
  function removeSchoolEmailNote(input) {
    var wrap = fieldWrapper(input);
    if (!wrap) return;
    clearSchoolEmailWarning(wrap);
    var note = wrap.querySelector("." + SCHOOL_NOTE_CLASS);
    if (note && note.parentNode) note.parentNode.removeChild(note);
  }
  function ensureSchoolEmailNote(input) {
    var wrap = fieldWrapper(input);
    if (!wrap) return null;
    var note = wrap.querySelector("." + SCHOOL_NOTE_CLASS);
    if (note) return note;
    var box = wrap.querySelector(".input");
    if (!box || !box.parentNode) return null;
    note = document.createElement("div");
    note.className = "hs-field-desc " + SCHOOL_NOTE_CLASS;
    note.id = (input.id || input.name) + "-school-note";
    note.textContent = SCHOOL_EMAIL_WORDS.note;
    box.parentNode.insertBefore(note, box.nextSibling);
    var described = (input.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
    if (described.indexOf(note.id) === -1) input.setAttribute("aria-describedby", described.concat(note.id).join(" "));
    return note;
  }
  // Shown on the way out of the box, like the typo hint; left alone when the
  // right state is already up, so a tap on its buttons is never lost to a
  // rebuild underneath it.
  function refreshSchoolEmailWarning(input) {
    if (!featureEnabled("schoolEmailNote") || !schoolEmailTarget(input)) return;
    var wrap = fieldWrapper(input);
    var note = ensureSchoolEmailNote(input);
    if (!wrap || !note) return;
    var value = String(input.value || "").trim().toLowerCase();
    if (!isSchoolEmail(value)) {
      clearSchoolEmailWarning(wrap);
      return;
    }
    var kept = schoolEmailKept[input.name] === value;
    var shown = schoolEmailParts(wrap).shown;
    if (shown && shown.getAttribute("data-contour-for") === value && (shown.className.indexOf(SCHOOL_KEPT_CLASS) !== -1) === kept) return;
    clearSchoolEmailWarning(wrap);
    note.style.display = "none";
    var node = document.createElement("div");
    node.setAttribute("data-contour-for", value);
    node.setAttribute("data-contour-name", input.name);
    if (kept) {
      node.className = SCHOOL_KEPT_CLASS;
      node.textContent = SCHOOL_EMAIL_WORDS.kept;
    } else {
      node.className = SCHOOL_WARN_CLASS;
      node.setAttribute("role", "status");
      var text = document.createElement("div");
      text.className = SCHOOL_WARN_CLASS + "__text";
      text.textContent = SCHOOL_EMAIL_WORDS.warn;
      var actions = document.createElement("div");
      actions.className = SCHOOL_WARN_CLASS + "__actions";
      [["change", SCHOOL_EMAIL_WORDS.change], ["keep", SCHOOL_EMAIL_WORDS.keep]].forEach(function (pair) {
        var button = document.createElement("button");
        button.type = "button";
        button.className = SCHOOL_WARN_CLASS + "__" + pair[0];
        button.textContent = pair[1];
        actions.appendChild(button);
      });
      node.appendChild(text);
      node.appendChild(actions);
    }
    note.parentNode.insertBefore(node, note.nextSibling);
  }
  function listenForSchoolEmails() {
    if (schoolEmailListening) return;
    schoolEmailListening = true;
    // On the document, not the node: HubSpot swaps the input out whenever
    // its own validation fires, and a listener on the old one would go deaf.
    document.addEventListener("focusout", function (event) {
      var input = event.target;
      if (input && input.tagName === "INPUT" && schoolEmailTarget(input)) refreshSchoolEmailWarning(input);
    }, true);
    document.addEventListener("input", function (event) {
      var input = event.target;
      // Typing only ever takes the nudge away; it comes back on the way out.
      if (input && input.tagName === "INPUT" && schoolEmailTarget(input) && !isSchoolEmail(input.value)) clearSchoolEmailWarning(fieldWrapper(input));
    }, true);
    document.addEventListener("click", function (event) {
      var button = event.target && event.target.closest ? event.target.closest("." + SCHOOL_WARN_CLASS + "__change, ." + SCHOOL_WARN_CLASS + "__keep") : null;
      if (!button) return;
      var holder = button.closest("." + SCHOOL_WARN_CLASS);
      var input = holder ? q('[name="' + holder.getAttribute("data-contour-name") + '"]') : null;
      if (!input) return;
      event.preventDefault();
      if (button.className.indexOf("__keep") !== -1) {
        schoolEmailKept[input.name] = String(input.value || "").trim().toLowerCase();
        refreshSchoolEmailWarning(input);
        return;
      }
      input.value = "";
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      clearSchoolEmailWarning(fieldWrapper(input));
      try {
        input.focus();
      } catch (err) { }
    }, true);
  }
  // From the form observer: puts the note on whichever box is the student's
  // right now and takes it off the other, so switching Student and Guardian
  // never leaves it under a parent's address. Idempotent: no write when the
  // note is already where it belongs.
  function enforceSchoolEmailNote() {
    if (!featureEnabled("schoolEmailNote")) return;
    injectSchoolEmailStyles();
    listenForSchoolEmails();
    [FIELD_SELECTORS.emailTemp, FIELD_SELECTORS.studentEmail].forEach(function (selector) {
      var input = q(selector);
      if (!input) return;
      if (schoolEmailTarget(input)) ensureSchoolEmailNote(input);
      else if (fieldWrapper(input) && fieldWrapper(input).querySelector("." + SCHOOL_NOTE_CLASS)) removeSchoolEmailNote(input);
    });
  }
  // allowShow is false until the person has left the field at least once, so a
  // box they have not reached yet is never marked wrong.
  function refreshContactFormatError(config, input, allowShow) {
    if (config.kind === "email") refreshEmailSuggestion(input, allowShow);
    if (contactFormatIsValid(config, input) || nativeErrorShowing(input)) {
      clearContourError(input, config.errorClass);
      return;
    }
    if (!allowShow) return;
    // The phone message depends on which country is selected, so it is set
    // each time rather than once at creation.
    // Written only on change: this runs from the form's MutationObserver, and
    // an unconditional textContent write is itself a mutation, so the observer
    // would feed itself and the page would spin (caught in the headless run,
    // 7 Sep 2026).
    if (config.kind === "phone") {
      var list = contourErrorList(input, config.errorClass);
      var label = list ? list.querySelector(".hs-error-msg") : null;
      var message = phoneLengthMessage(phoneGroupDial(input));
      if (label && label.textContent !== message) label.textContent = message;
    }
    showContourError(input, config.errorClass);
  }
  function contactFormatTouched(input) {
    return input.getAttribute(CONTACT_FORMAT_TOUCHED_ATTR) === "1";
  }
  // Called from the form observer, so ours appears the moment HubSpot withdraws
  // its own message and disappears again the moment HubSpot posts one.
  function refreshAllContactFormatErrors() {
    CONTACT_FORMAT_FIELDS.forEach(function (config) {
      var input = typableInput(q(config.selector));
      if (input) refreshContactFormatError(config, input, contactFormatTouched(input));
    });
  }
  function enforceContactFormatField(config) {
    var input = typableInput(q(config.selector));
    if (!input) return;
    // Runs on every mutation, so skip an input that already carries the check.
    // A re-render replaces the node, dropping the flag, which re-binds it.
    if (input.getAttribute(CONTACT_FORMAT_BOUND_ATTR) === "1") return;
    input.setAttribute(CONTACT_FORMAT_BOUND_ATTR, "1");
    ensureContourError(input, config.errorClass, config.message);
    input.addEventListener("blur", function () {
      input.setAttribute(CONTACT_FORMAT_TOUCHED_ATTR, "1");
      refreshContactFormatError(config, input, true);
      syncFieldErrorAria();
    });
    input.addEventListener("input", function () {
      // Typing only ever takes the message away; it comes back on the way out.
      refreshContactFormatError(config, input, false);
    });
    if (formRoot && !contactFormatSubmitGates[config.errorClass]) {
      contactFormatSubmitGates[config.errorClass] = true;
      // Registered once for the lifetime of the form: formRoot survives the
      // field re-renders, so the check re-resolves the input each time it runs
      // rather than closing over a node that may since have been replaced.
      registerSubmitValidator({
        isValid: function () {
          var current = typableInput(q(config.selector));
          return !current || contactFormatIsValid(config, current);
        },
        showError: function () {
          var current = typableInput(q(config.selector));
          if (!current) return;
          current.setAttribute(CONTACT_FORMAT_TOUCHED_ATTR, "1");
          refreshContactFormatError(config, current, true);
          reportFieldError(fieldWrapper(current) || current, current);
        },
        anchor: function () {
          var current = typableInput(q(config.selector));
          return current ? fieldWrapper(current) || current : null;
        }
      });
    }
  }
  function enforceAllContactFormatValidation() {
    CONTACT_FORMAT_FIELDS.forEach(enforceContactFormatField);
  }
  function watchContactFields() {
    if (!formRoot) return;
    // student_email sits inside the Contact Type dependent group, so it isn't
    // in the DOM at init, and HubSpot rebuilds any of these fields when its own
    // validation fires — the same behaviour watchStudentPhoneField() handles.
    // Both binders are idempotent, so the nodes they add themselves just no-op
    // on the next observer callback.
    var observer = new MutationObserver(function () {
      enforceAllContactFormatValidation();
      enforceGuardianStudentEmailValidation();
      // Prefilled email locks land here too: student_email joins the DOM only
      // after the Guardian radio is set, and HubSpot re-renders swap in fresh
      // unlocked nodes. The binder no-ops on anything already locked.
      enforcePrefilledFieldLock();
      enforceEmailDeliverabilityValidation();
      enforceSchoolEmailNote();
      enforceStudentEmailRecognition();
      // enforceDuplicateEmailValidation(); // parked — see DUPLICATE EMAIL GUARD
      refreshAllContactFormatErrors();
      // The student fields join the DOM only after the Guardian radio is set,
      // so their card header, row classes and shortened labels can only be
      // painted from here. Idempotent — repeat passes make no DOM writes, so
      // this observer never feeds itself.
      updatePersonGroups();
    });
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  /* =========================================================
     GUARDIAN EMAIL vs STUDENT EMAIL
     -----------------------------------------------------------
     On the Guardian flow one submission records two people, and HubSpot
     creates a contact for each. The same address on both collapses them onto
     a single record, taking the guardian's details with it, so the pair has
     to differ. Only checked while the student fields are on the page.
     ========================================================= */
  var EMAIL_PAIR_ERROR_CLASS = "contour-student-email-same-error";
  var EMAIL_PAIR_MESSAGE = "The student email must be different from the guardian email.";
  var EMAIL_PAIR_BOUND_ATTR = "data-contour-email-pair-check";
  var emailPairSubmitGateBound = false;
  var emailPairContactTypeBound = false;
  function emailPairInputs() {
    var guardian = q(FIELD_SELECTORS.emailTemp);
    var student = q(FIELD_SELECTORS.studentEmail);
    if (!guardian || !student) return null;
    var wrap = fieldWrapper(student);
    if (wrap && !isFieldWrapVisible(wrap)) return null;
    return { guardian: guardian, student: student };
  }
  function emailPairIsValid() {
    if (!isGuardianContactType()) return true;
    var pair = emailPairInputs();
    if (!pair) return true;
    var guardian = (pair.guardian.value || "").trim().toLowerCase();
    var student = (pair.student.value || "").trim().toLowerCase();
    // A half-typed address is not a clash yet; the required check covers blanks.
    if (guardian === "" || student === "") return true;
    return guardian !== student;
  }
  function updateEmailPairError(showWhenInvalid) {
    var pair = emailPairInputs();
    if (!pair) return;
    ensureContourError(pair.student, EMAIL_PAIR_ERROR_CLASS, EMAIL_PAIR_MESSAGE);
    if (emailPairIsValid()) {
      clearContourError(pair.student, EMAIL_PAIR_ERROR_CLASS);
      return;
    }
    if (showWhenInvalid) showContourError(pair.student, EMAIL_PAIR_ERROR_CLASS);
  }
  function enforceGuardianStudentEmailValidation() {
    if (!emailPairContactTypeBound) {
      emailPairContactTypeBound = true;
      // Switching to the student flow takes the student fields off the page,
      // so a clash raised under Guardian must not be left showing behind them.
      onContactTypeChange(function () {
        updateEmailPairError(false);
      });
    }
    var pair = emailPairInputs();
    if (!pair) return;
    ensureContourError(pair.student, EMAIL_PAIR_ERROR_CLASS, EMAIL_PAIR_MESSAGE);
    // Either box can be the one that creates the clash, so both are watched,
    // and the message always renders under Student Email — the field the
    // person filling the form is meant to change.
    [pair.guardian, pair.student].forEach(function (input) {
      if (input.getAttribute(EMAIL_PAIR_BOUND_ATTR) === "1") return;
      input.setAttribute(EMAIL_PAIR_BOUND_ATTR, "1");
      input.addEventListener("blur", function () {
        updateEmailPairError(true);
      });
      input.addEventListener("input", function () {
        updateEmailPairError(false);
      });
    });
    if (formRoot && !emailPairSubmitGateBound) {
      emailPairSubmitGateBound = true;
      registerSubmitValidator({
        isValid: emailPairIsValid,
        showError: function () {
          updateEmailPairError(true);
          var current = emailPairInputs();
          if (current) reportFieldError(fieldWrapper(current.student) || current.student, current.student);
        },
        anchor: function () {
          var current = emailPairInputs();
          return current ? fieldWrapper(current.student) : null;
        }
      });
    }
  }
  /* =========================================================
     EMAIL DELIVERABILITY CHECK
     -----------------------------------------------------------
     The structure check above says whether a string is shaped like an
     address. This asks functions/email-verify whether the address could
     take mail: the domain exists, it runs a mail server (or, per RFC
     5321, at least answers on its own name), and it is not a throwaway
     inbox. The verdict is about the domain — nothing on our side probes
     the mailbox, since Google Cloud blocks outbound SMTP and the big
     providers accept every recipient anyway — so it is remembered per
     domain as well as per address, and a guardian and student at the
     same domain cost one lookup between them.

     When the lookup runs: on the way out of either email box, once the
     address is structurally sound and not the same as the other person's
     (the pair check owns that clash, and there is nothing to verify
     twice). Never while typing. Locked prefilled addresses came out of
     HubSpot and are skipped.

     Failure is open: a timeout or a 5xx yields "unknown", which passes.
     Our own outage must never hold a sign-up. A submit that lands before
     the first verdict is held by emailVerifyPendingGate(), resolved,
     and re-issued — clean addresses go straight through on the retry,
     bad ones report the same way every other check does.
     ========================================================= */
  var EMAIL_VERIFY_ERROR_CLASS = "contour-email-verify-error";
  var EMAIL_VERIFY_BOUND_ATTR = "data-contour-email-verify";
  var EMAIL_VERIFY_TIMEOUT_MS = 4000;
  var EMAIL_VERIFY_SLOTS = [
    { key: "emailTemp", selector: FIELD_SELECTORS.emailTemp },
    { key: "studentEmail", selector: FIELD_SELECTORS.studentEmail },
    { key: "addGuardianEmail", selector: FIELD_SELECTORS.addGuardianEmail }
  ];
  // Keyed by the function's reason vocabulary.
  var EMAIL_VERIFY_MESSAGES = {
    syntax: "Please enter a valid email address.",
    no_domain: "Please enter a valid email address.",
    no_mx: "Please enter a valid email address.",
    null_mx: "Please enter a valid email address.",
    disposable: "Temporary email addresses aren't accepted. Please use a permanent address."
  };
  var EMAIL_VERIFY_FALLBACK_MESSAGE = "We couldn't verify this email address. Please check it.";
  // { status: "valid" | "invalid" | "unknown", reason, scope, domain }
  var emailVerifyByAddress = {};
  var emailVerifyByDomain = {};
  var emailVerifyPending = {};
  var emailVerifyGatesBound = {};
  var emailVerifyPendingGateBound = false;
  var emailVerifyContactTypeBound = false;

  function emailVerifyEnabled() {
    if (!featureEnabled("emailDeliverabilityCheck") || !EMAIL_VERIFY_ENDPOINT) return false;
    return typeof window.fetch === "function";
  }
  function emailVerifyValue(input) {
    return ((input && input.value) || "").trim().toLowerCase();
  }
  function emailVerifyDomain(value) {
    var at = value.lastIndexOf("@");
    return at < 0 ? "" : value.slice(at + 1);
  }
  // The box a slot names, but only while it is in play: on the page, on
  // screen and typable. student_email sits in the Contact Type dependent
  // group and lingers for a moment after the flow switches away from it.
  function emailVerifySlotInput(slot) {
    if (!emailVerifyEnabled()) return null;
    var input = q(slot.selector);
    if (!input || input.readOnly || input.disabled) return null;
    var wrap = fieldWrapper(input);
    if (wrap && !isFieldWrapVisible(wrap)) return null;
    return input;
  }
  // Worth a lookup. Blank and malformed are other checks' to report, and
  // two boxes holding the same address are the pair check's — no round
  // trip is spent until that is put right.
  function emailVerifyCheckable(value) {
    if (value === "" || !emailStructureIsValid(value)) return false;
    return emailPairIsValid();
  }
  // The remembered verdict for an address, or null when it has none. A
  // domain-scoped verdict answers for every address at that domain.
  function emailVerifyVerdict(value) {
    if (Object.prototype.hasOwnProperty.call(emailVerifyByAddress, value)) return emailVerifyByAddress[value];
    var domain = emailVerifyDomain(value);
    if (domain && Object.prototype.hasOwnProperty.call(emailVerifyByDomain, domain)) return emailVerifyByDomain[domain];
    return null;
  }
  function rememberEmailVerdict(value, verdict) {
    emailVerifyByAddress[value] = verdict;
    if (verdict.scope !== "domain") return;
    var domain = verdict.domain || emailVerifyDomain(value);
    if (domain) emailVerifyByDomain[domain] = verdict;
  }
  function emailVerifyRequest(value) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, EMAIL_VERIFY_TIMEOUT_MS) : null;
    // A plain GET with no custom headers, so the browser sends it without a
    // preflight: one round trip per address.
    return fetch(EMAIL_VERIFY_ENDPOINT + "?email=" + encodeURIComponent(value), controller ? { signal: controller.signal } : undefined).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }
  // One lookup per address, shared by whoever asks while it is in flight.
  // "unknown" is remembered too — otherwise the pending gate would re-ask
  // and re-hold the submit forever on a dead network — but a blur retries
  // it, since the next attempt may well get through.
  function lookupEmailVerdict(value, retryUnknown) {
    var known = emailVerifyVerdict(value);
    if (known && !(retryUnknown && known.status === "unknown")) return Promise.resolve(known);
    if (emailVerifyPending[value]) return emailVerifyPending[value];
    var request = emailVerifyRequest(value).then(function (data) {
      var status = data && (data.status === "invalid" || data.status === "valid") ? data.status : "unknown";
      return {
        status: status,
        reason: (data && data.reason) || null,
        scope: data && data.scope === "domain" ? "domain" : "address",
        domain: (data && data.domain) || ""
      };
    }).catch(function (err) {
      console.warn("Contour Form 1 logic: email check failed:", err);
      return { status: "unknown", reason: "network", scope: "address", domain: "" };
    }).then(function (verdict) {
      rememberEmailVerdict(value, verdict);
      delete emailVerifyPending[value];
      return verdict;
    });
    emailVerifyPending[value] = request;
    return request;
  }
  // Unknown and not-yet-asked both pass here; the pending gate resolves the
  // latter before the form leaves.
  function emailVerifySlotIsValid(slot) {
    var input = emailVerifySlotInput(slot);
    if (!input) return true;
    var value = emailVerifyValue(input);
    if (!emailVerifyCheckable(value)) return true;
    var verdict = emailVerifyVerdict(value);
    return !verdict || verdict.status !== "invalid";
  }
  function updateEmailVerifyError(slot) {
    var input = q(slot.selector);
    if (!input) return;
    var list = ensureContourError(input, EMAIL_VERIFY_ERROR_CLASS, EMAIL_VERIFY_FALLBACK_MESSAGE);
    if (emailVerifySlotIsValid(slot)) {
      clearContourError(input, EMAIL_VERIFY_ERROR_CLASS);
      return;
    }
    var verdict = emailVerifyVerdict(emailVerifyValue(input));
    var label = list && list.querySelector(".hs-error-msg");
    if (label) label.textContent = EMAIL_VERIFY_MESSAGES[verdict && verdict.reason] || EMAIL_VERIFY_FALLBACK_MESSAGE;
    showContourError(input, EMAIL_VERIFY_ERROR_CLASS);
  }
  // Both boxes, so a clash cleared in one box lets the remembered verdict
  // on the other show again, and a flow switch takes a stale message with it.
  function refreshEmailVerifyErrors() {
    EMAIL_VERIFY_SLOTS.forEach(updateEmailVerifyError);
  }
  function checkEmailVerifyOnBlur(slot) {
    var input = emailVerifySlotInput(slot);
    if (!input) return;
    var value = emailVerifyValue(input);
    if (!emailVerifyCheckable(value)) {
      clearContourError(input, EMAIL_VERIFY_ERROR_CLASS);
      return;
    }
    lookupEmailVerdict(value, true).then(function () {
      // Typed on since leaving: whatever is in the box now owns the
      // verdict, and its own blur will ask for it.
      if (emailVerifyValue(input) !== value) return;
      refreshEmailVerifyErrors();
      syncFieldErrorAria();
    });
  }
  // Submit can beat the first verdict: Enter inside the box, or a quick
  // click after a paste. The submission is held for whatever is still
  // outstanding, then re-issued. Remembered-clean addresses pass straight
  // through on the retry; bad ones are reported like any sync failure.
  function emailVerifyPendingGate(e) {
    var waiting = [];
    EMAIL_VERIFY_SLOTS.forEach(function (slot) {
      var input = emailVerifySlotInput(slot);
      if (!input) return;
      var value = emailVerifyValue(input);
      if (!emailVerifyCheckable(value)) return;
      if (emailVerifyVerdict(value)) return;
      if (waiting.indexOf(value) === -1) waiting.push(value);
    });
    if (waiting.length === 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    markSubmitBusy(true);
    Promise.all(waiting.map(function (value) {
      return lookupEmailVerdict(value, false);
    })).then(function () {
      markSubmitBusy(false);
      var flagged = [];
      EMAIL_VERIFY_SLOTS.forEach(function (slot) {
        updateEmailVerifyError(slot);
        if (emailVerifySlotIsValid(slot)) return;
        var input = emailVerifySlotInput(slot);
        if (input) flagged.push({ wrap: fieldWrapper(input) || input, input: input });
      });
      if (flagged.length === 0) {
        if (typeof formRoot.requestSubmit === "function") {
          formRoot.requestSubmit();
        } else {
          var button = submitButtonEl();
          if (button) button.click();
        }
        return;
      }
      // The verdict can land a second after the click, by which time the
      // caret may have moved on. Always scroll to the reason the submit did
      // nothing, but only take focus if nothing else holds it.
      var active = document.activeElement;
      var caretIsFree = !active || active === document.body || active.type === "submit" || active.tagName === "BUTTON";
      reportFieldError(flagged[0].wrap, caretIsFree ? flagged[0].input : null);
      showFormErrorSummary(flagged.map(function (item) {
        return item.wrap;
      }));
      syncFieldErrorAria();
    });
  }
  // Called from init() ahead of the first registerSubmitValidator(), so this
  // capture listener sits before runSubmitGate and holds the submit before
  // the gate has marked the form busy or cleared the draft.
  function bindEmailVerifyPendingGate() {
    if (!formRoot || emailVerifyPendingGateBound || !emailVerifyEnabled()) return;
    emailVerifyPendingGateBound = true;
    formRoot.addEventListener("submit", emailVerifyPendingGate, true);
  }
  function enforceEmailDeliverabilityValidation() {
    if (!emailVerifyEnabled()) return;
    if (!emailVerifyContactTypeBound) {
      emailVerifyContactTypeBound = true;
      onContactTypeChange(refreshEmailVerifyErrors);
    }
    EMAIL_VERIFY_SLOTS.forEach(function (slot) {
      // Bound whether or not the box is in play right now: HubSpot swaps
      // nodes on re-render, and the observer brings the fresh one back here.
      var input = q(slot.selector);
      if (input && input.getAttribute(EMAIL_VERIFY_BOUND_ATTR) !== "1") {
        input.setAttribute(EMAIL_VERIFY_BOUND_ATTR, "1");
        input.addEventListener("blur", function () {
          checkEmailVerifyOnBlur(slot);
        });
        input.addEventListener("input", function () {
          // Typing only ever takes the message away; it comes back on the way out.
          clearContourError(input, EMAIL_VERIFY_ERROR_CLASS);
        });
      }
      if (formRoot && !emailVerifyGatesBound[slot.key]) {
        emailVerifyGatesBound[slot.key] = true;
        registerSubmitValidator({
          isValid: function () {
            return emailVerifySlotIsValid(slot);
          },
          showError: function () {
            var current = emailVerifySlotInput(slot);
            if (!current) return;
            updateEmailVerifyError(slot);
            reportFieldError(fieldWrapper(current) || current, current);
          },
          anchor: function () {
            var current = emailVerifySlotInput(slot);
            return current ? fieldWrapper(current) || current : null;
          }
        });
      }
    });
    bindEmailVerifyPendingGate();
  }

  /* =========================================================
     STUDENT EMAIL RECOGNITION
     -----------------------------------------------------------
     One box is checked against HubSpot, and it is always the student's: on
     the Student flow that is email_2 (the visitor is the student), on the
     Guardian flow it is student_email. The guardian's own address is never
     looked up — a parent signing a second child up is entitled to reuse it,
     and that was the whole reason the old blanket duplicate guard was parked.

     The verdict comes back classified rather than raw (see /exists in
     functions/prefetch/index.js), so the browser learns one of three things
     and nothing else about the record behind the address:

       clear    — nobody we act on holds it. Carry on.
       student  — it already belongs to a student. Offer to email them the
                  link that continues their existing signup, rather than
                  letting them build a duplicate by hand.
       guardian — it belongs to a parent or guardian, so it cannot also be
                  the student's. Point at the field it does belong in.

     Both non-clear verdicts hold the submit: the flowchart's two exits are
     "that's me, send the link" and "not me, use a different address", and
     both of them leave this form rather than submitting it.

     Failure is open. A timeout, a 5xx or an unreachable function yields
     "unknown", which passes — our own outage must never cost a signup.
     ========================================================= */
  var STUDENT_RECOGNITION_ERROR_CLASS = "contour-student-recognition-error";
  var STUDENT_RECOGNITION_BOUND_ATTR = "data-contour-student-recognition";
  var STUDENT_RECOGNITION_PANEL_CLASS = "contour-recognition";
  // Only one panel is ever on the page, so a fixed id is safe and keeps the
  // trigger's aria-describedby pointing at something that exists.
  var STUDENT_RECOGNITION_TIP_ID = "contour-recognition-tip";
  // Said twice in the panel and shown once: the tooltip carries it for a
  // pointer, the block under the button carries it on a phone. Held here so
  // the two cannot drift apart.
  // Ends mid-sentence on purpose: the clear link is the last clause, not a
  // second line under it (Amrit, 20 Sep 2026). No name in here — the title
  // two lines up already asks "Is this you, <name>?", and a third of matched
  // records carry no firstname at all, so the pronoun is both shorter and the
  // only version that always works.
  var STUDENT_RECOGNITION_ESCAPE_TEXT = "Not you? Use a different email to sign up as someone new, or ";
  var STUDENT_RECOGNITION_CLEAR_LABEL = "clear the form";
  var STUDENT_RECOGNITION_TIMEOUT_MS = 5000;
  // Guardian verdicts are a plain field error, so they read like every other
  // correction the form asks for. The wording has to differ by flow: on the
  // Guardian flow there is a Guardian Email box on screen to point at, and on
  // the Student flow there is not — the fix there is to switch flows or use
  // the student's own address.
  var STUDENT_RECOGNITION_GUARDIAN_TITLE = "We have this as a guardian's email in our records";
  // Both say the same thing first — we hold this on a grown-up's record — and
  // then differ only in the way out, because the way out differs. On the
  // Guardian flow the address is simply in the wrong one of two boxes. On the
  // Student flow the button below the message does the switch, so the words
  // stop short of instructions the button has already taken care of.
  var STUDENT_RECOGNITION_GUARDIAN_BODY_GUARDIAN_FLOW =
    "To continue, move it up to Guardian Email and give the student their own address here.";
  var STUDENT_RECOGNITION_GUARDIAN_BODY_STUDENT_FLOW =
    "To continue, sign up as the parent or guardian, or use the student's own email here.";
  function studentRecognitionGuardianBody() {
    return isGuardianContactType()
      ? STUDENT_RECOGNITION_GUARDIAN_BODY_GUARDIAN_FLOW
      : STUDENT_RECOGNITION_GUARDIAN_BODY_STUDENT_FLOW;
  }
  // The sentence the error list carries. It stays whole because the error
  // summary and the screen reader read it on its own, away from the panel
  // that shows the same thing on screen.
  function studentRecognitionGuardianMessage() {
    return STUDENT_RECOGNITION_GUARDIAN_TITLE + ". " + studentRecognitionGuardianBody();
  }
  // { status, fullName, canSendLink } keyed by address.
  var studentRecognitionByAddress = {};
  var studentRecognitionPending = {};
  // "idle" | "sending" | "sent" | "failed", keyed by address, so a link
  // already sent still reads as sent if the visitor comes back to the box.
  var studentRecognitionSendState = {};
  /* Whether the visitor has tried to submit while one of these blocks was
     standing. Until they have, every verdict is presented the same neutral way
     the student offer always was: a grey panel, no red on the box. The
     guardian verdict used to go red the moment the field blurred, which made
     two states that block submission for the same reason look like different
     severities (Amrit, 20 Sep 2026).

     Pressing submit is what turns both of them red, panel and box together,
     because that is the moment the block actually costs the visitor something.
     Keyed to the address, so correcting it drops the alarm rather than
     carrying it onto the next thing they type. */
  var studentRecognitionRaisedFor = "";
  function studentRecognitionIsRaised(value) {
    return !!value && studentRecognitionRaisedFor === value;
  }
  var studentRecognitionGateBound = false;
  var studentRecognitionPendingGateBound = false;
  var studentRecognitionContactTypeBound = false;
  var studentRecognitionStylesInjected = false;

  // Read as the file loads, which is the only moment the URL can be trusted:
  // a dud link strips the parameter the moment prefetch answers "not found",
  // and a live one strips it on the student's first edit. Reading it later
  // would switch this check on halfway through a pre-fill session and tell a
  // student their own address was already taken.
  var STUDENT_RECOGNITION_ARRIVED_ON_LINK = getUrlParam(STUDENT_ID_PARAM).trim() !== "";
  function studentRecognitionEnabled() {
    if (!featureEnabled("studentEmailRecognition") || !PREFETCH_ENDPOINT) return false;
    if (typeof window.fetch !== "function") return false;
    // A pre-fill link IS the answer this check offers. Someone already holding
    // one must not be told their own address is taken. prefillLinkSession is
    // the sticky half of the same fact — it survives the parameter going.
    return !STUDENT_RECOGNITION_ARRIVED_ON_LINK && !prefillLinkSession;
  }
  // Which box holds the student's address right now. Only ever one.
  function studentRecognitionSelector() {
    return isGuardianContactType() ? FIELD_SELECTORS.studentEmail : FIELD_SELECTORS.emailTemp;
  }
  // The box, but only while it is in play: on the page, on screen, and
  // typable. student_email sits in the Contact Type dependent group and
  // lingers for a moment after the flow switches away from it; a locked
  // prefilled address came out of HubSpot and has nothing to learn here.
  function studentRecognitionInput() {
    if (!studentRecognitionEnabled()) return null;
    var input = q(studentRecognitionSelector());
    if (!input || input.readOnly || input.disabled) return null;
    var wrap = fieldWrapper(input);
    if (wrap && !isFieldWrapVisible(wrap)) return null;
    return input;
  }
  function studentRecognitionValue(input) {
    return ((input && input.value) || "").trim().toLowerCase();
  }
  // Worth a round trip. Blank and malformed belong to the format check, and
  // a student address that merely duplicates the guardian's belongs to the
  // pair check — neither is spent on the network until it is put right.
  function studentRecognitionCheckable(value) {
    if (value === "" || !emailStructureIsValid(value)) return false;
    return emailPairIsValid();
  }
  function studentRecognitionVerdict(value) {
    return Object.prototype.hasOwnProperty.call(studentRecognitionByAddress, value)
      ? studentRecognitionByAddress[value]
      : null;
  }
  function studentRecognitionRequest(value) {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, STUDENT_RECOGNITION_TIMEOUT_MS) : null;
    // A plain GET with no custom headers, so the browser sends it without a
    // preflight: one round trip per address.
    return fetch(PREFETCH_ENDPOINT + "/exists?email=" + encodeURIComponent(value), controller ? { signal: controller.signal } : undefined).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }
  // One lookup per address, shared by whoever asks while it is in flight.
  // "unknown" is remembered so the pending gate cannot re-ask and re-hold the
  // submit forever on a dead network, but a fresh blur retries it — the next
  // attempt may well get through.
  function lookupStudentRecognition(value, retryUnknown) {
    var known = studentRecognitionVerdict(value);
    if (known && !(retryUnknown && known.status === "unknown")) return Promise.resolve(known);
    if (studentRecognitionPending[value]) return studentRecognitionPending[value];
    var request = studentRecognitionRequest(value).then(function (data) {
      var status = data && data.status;
      if (status !== "student" && status !== "guardian") status = "clear";
      return {
        status: status,
        fullName: String((data && data.fullName) || "").trim(),
        firstName: String((data && data.firstName) || "").trim(),
        canSendLink: !!(data && data.canSendLink)
      };
    }).catch(function (err) {
      console.warn("Contour Form 1 logic: student email check failed:", err);
      return { status: "unknown", fullName: "", firstName: "", canSendLink: false };
    }).then(function (verdict) {
      studentRecognitionByAddress[value] = verdict;
      delete studentRecognitionPending[value];
      return verdict;
    });
    studentRecognitionPending[value] = request;
    return request;
  }
  // Only a clear address leaves. A match on either kind of record is a block,
  // and so is a check that has not come back — the whole point of the check is
  // that a second account cannot be opened behind its back, and a check that
  // silently passes when the network is down is not a check (Amrit, 19 Sep
  // 2026). Not-yet-asked still passes here; the pending gate resolves that one
  // before the form leaves.
  //
  // The cost of this is real and worth saying out loud: while the prefetch
  // endpoint is down, nobody can submit this form. The unknown panel's "Try
  // again" is the only way through, by design.
  function studentRecognitionIsValid() {
    var input = studentRecognitionInput();
    if (!input) return true;
    var value = studentRecognitionValue(input);
    if (!studentRecognitionCheckable(value)) return true;
    var verdict = studentRecognitionVerdict(value);
    if (!verdict) return true;
    if (verdict.status === "clear") return true;
    // "unknown" is our failure, not theirs — see blockOnUnresolvedEmailCheck.
    return verdict.status === "unknown" && !featureEnabled("blockOnUnresolvedEmailCheck");
  }

  function injectStudentRecognitionStyles() {
    if (studentRecognitionStylesInjected) return;
    studentRecognitionStylesInjected = true;
    if (document.getElementById("contour-recognition-styles")) return;
    // Injected from here rather than css/form1.css: the live page loads only
    // this file, so a rule that is not written by JS never reaches production.
    var style = document.createElement("style");
    style.id = "contour-recognition-styles";
    var navy = "#0C3166";
    // The form's highlighter, the pair the active campus-map tab already uses.
    var lime = "#D7FC3D";
    var c = "." + STUDENT_RECOGNITION_PANEL_CLASS;
    style.textContent = "" +
      // flex-basis 100% is what takes it across the whole card. The email box
      // it belongs to is a 50% tile inside .contour-person-group-host, and a
      // panel carrying the only call to action on screen reads as a footnote
      // at half width. order keeps it last whatever order the rows are in.
      //
      // The panel is a note about the box above it, so it wears the form's own
      // container language rather than inventing a second one: the navy tint
      // the section-box headers are painted in, the navy hairline every card
      // edge uses, and the 16px corner the section boxes and the person-group
      // box already wear. It was cream (#FFF9F1) on a 12px corner until now,
      // which is exactly what the input boxes look like — so a reader coming
      // down the column met it as one more empty field before they met it as
      // something to read. The tint is what keeps it visible inside the white
      // card without borrowing the inputs\' peach.
      //
      // It runs the full width of the section's content area — no side margins
      // of its own. It used to sit 24px in on both sides to line its edges up
      // with the field boxes, which left a gutter down each side of a panel
      // that is already inside the section box's own 22px. Its edges now land
      // where the card's edges land, and the 24px moves into its padding, so
      // the text still starts on the same grid line as the labels above it.
      //
      // Four rows, two columns. The footer spans. The title, body and failure
      // note share their rows with the button, which spans those three and
      // centres against them, so the button never owns a row of its own —
      // that is what keeps the panel wide and shallow.
      ".hs-form " + c + " { flex: 0 0 100%; width: 100%; order: 99; box-sizing: border-box; margin: 6px 0 0; padding: 14px 24px 16px; background: rgba(12,49,102,0.045); border: 1px solid rgba(12,49,102,0.12); border-radius: 16px; flex-basis: 100%;" +
      " display: grid; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: \'badge title cta\' \'badge body cta\' \'badge note cta\'; column-gap: 24px; align-items: start; }" +
      // The badge column owns its own gutter, narrower than the 24px between
      // the prose and the button — it belongs to the title it sits beside.
      // Pinned to the title by default. Centring it down the whole panel was
      // tried and reverted (Amrit, 20 Sep 2026): against three lines of prose
      // it lands beside the middle of a sentence and points at nothing.
      //
      // The exception is a panel only two lines deep, where the midline and
      // the title are near enough the same place and centring reads better.
      // That cannot be asked in CSS, so JS measures the body and sets
      // --compact. See syncStudentRecognitionBadgeAlignment.
      ".hs-form " + c + "__badge { grid-area: badge; align-self: start; margin-right: -10px; flex: 0 0 auto; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px; box-sizing: border-box; border: 2px solid " + navy + "; border-radius: 50%; background: #007AFF; color: #FFFFFF; }" +
      // The disc stays the form's blue whoever the record belongs to (Amrit,
      // 20 Sep 2026): the panel's own red tint and border already carry the
      // severity, and a red disc inside a red panel doubled up on it. Only a
      // check that could not run goes grey, because grey is the absence of an
      // answer rather than a worse one.
      ".hs-form " + c + "__badge--muted { background: #8595AE; }" +
      ".hs-form " + c + "--compact " + c + "__badge { align-self: center; }" +
      ".hs-form " + c + "__title { grid-area: title; }" +
      ".hs-form " + c + "__body { grid-area: body; }" +
      // Its own row, not the footer's: the send-failure note and the footer
      // are both on screen at once when a send fails, and sharing an area
      // would stack them on top of each other.
      ".hs-form " + c + "__note { grid-area: note; }" +
      // Stretched across the three rows it spans rather than centred in them,
      // so the rule down its left side runs the full height of the text it
      // divides; the button is then centred inside it by the flex box. The
      // rule is the panel's own hairline — it splits the panel into what it
      // has to say and what it wants you to do (Amrit, 18 Sep 2026).
      ".hs-form " + c + "__cta { grid-area: cta; position: relative; align-self: stretch; justify-self: end; display: flex; align-items: center; padding-left: 24px; border-left: 1px solid rgba(12,49,102,0.12); }" +
      /* The cell is not the region. It spans the three grid rows and ends at
         the grid's content edge, so three strips of the right-hand side sat
         outside it and still raised the tooltip: the panel's 14px top padding,
         its 16px bottom padding, and the 24px of right padding beyond the
         button. The 24px grid gap on the left was outside it too.

         So the hit area is pushed out to the panel's own border on all four
         sides, in the panel's padding values. A pseudo-element rather than a
         negative margin, which would drag the separator rule out with it. */
      '.hs-form ' + c + '__cta::before { content: ""; position: absolute; top: -14px; right: -24px; bottom: -16px; left: -24px; }' +
      // The pseudo-element is positioned and the button was not, so it painted
      // over the button and swallowed its clicks. Positioning the button puts
      // it back on top: both are z-index auto, so they paint in DOM order and
      // the button comes second.
      ".hs-form button" + c + "__send { position: relative; }" +
      // The standing label every other block in this form opens with: the
      // uppercase, letter-spaced navy line the person-group segments wear. It
      // says what the panel is before the sentence has to, which is what lets
      // the title come down off section-header size.
      // The guardian verdict is a block, not an offer, so it borrows the
      // colours the errored tab already wears rather than an orange that
      // appears nowhere else on the form.
      ".hs-form " + c + "--warning { background: rgba(200,16,46,0.04); border-color: rgba(200,16,46,0.30); }" +
      ".hs-form " + c + "--muted { border-style: dashed; }" +
      // The weight is carried by the name alone — "Is this you, <b>Priya
      // Shah</b>?" puts the emphasis on the only part the reader has to check.
      // Sized under the section headers rather than over them: this is a note
      // inside the Contact card, not a new section of the form.
      //
      // A standing label ("Existing sign-up") sat above this for one pass and
      // came out again: it spent a whole line, and the gap under it, saying
      // what the question underneath already says (Amrit, 18 Sep 2026).
      ".hs-form " + c + "__title { display: block; margin: 0 0 6px; font-size: 15.5px; font-weight: 600; line-height: 1.35; color: " + navy + "; }" +
      // Half a word-space between the name and the question mark, so the "?"
      // reads as the sentence's punctuation rather than as part of the name
      // (Amrit, 19 Sep 2026). Set here rather than as a space character in
      // the text: a real space would be a line-break opportunity, and the
      // question mark could end up alone on the next line.
      ".hs-form " + c + "__name { font-weight: 800; margin-right: 2px; }" +
      ".hs-form " + c + "__body { display: block; margin: 0; font-size: 13.5px; line-height: 1.5; color: #516383; }" +
      // The pill the form's own tabs and segment labels wear, filled with the
      // highlighter. Flat rather than raised: the only shadow this form uses
      // is the section boxes\' 1px hairline of one, so a button on a 10px drop
      // read as a widget dropped in from somewhere else. On a tinted panel the
      // lime is prominence enough.
      ".hs-form button" + c + "__send { appearance: none; -webkit-appearance: none; white-space: nowrap; display: inline-flex; align-items: center; gap: 8px; border: 0; border-radius: 999px; background: " + lime + "; color: " + navy + "; font: inherit; font-size: 14px; font-weight: 700; line-height: 1.3; padding: 10px 20px; cursor: pointer; transition: filter .15s ease; }" +
      ".hs-form button" + c + "__send:hover { filter: brightness(0.94); }" +
      // Both alternatives to the lime: this panel only ever offers one action,
      // and the highlighter is reserved for the one that finishes the job.
      // Switching flow and retrying a check are both navigation.
      ".hs-form button" + c + "__send--switch { background: " + navy + "; color: #FFFFFF; transition: background-color .15s ease, transform .15s ease, box-shadow .15s ease; }" +
      // filter: brightness on a dark fill barely moves, so this one lifts and
      // lightens instead of leaning on the shared hover.
      ".hs-form button" + c + "__send--switch:hover { filter: none; background: #164C93; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(12,49,102,0.22); }" +
      ".hs-form button" + c + "__send--switch:active { transform: translateY(0); box-shadow: 0 1px 4px rgba(12,49,102,0.20); }" +
      ".hs-form button" + c + "__send--switch:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12,49,102,0.30); }" +
      ".hs-form button" + c + "__send--quiet { background: transparent; color: " + navy + "; box-shadow: inset 0 0 0 1px rgba(12,49,102,0.35); }" +
      ".hs-form button" + c + "__send--quiet:hover { filter: none; background: rgba(12,49,102,0.06); }" +
      ".hs-form button" + c + "__send:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12,49,102,0.25); }" +
      ".hs-form button" + c + "__send[disabled] { opacity: 0.55; cursor: default; filter: none; }" +
      // --- the "not your account?" tooltip -----------------------------------
      // A 16px ring on the end of the question, sized to sit inside the
      // title's line box rather than push it open.
      // Two more word-spaces of air: at 11px the glyph read as part of the
      // question mark rather than as its own control (Amrit, 18 Sep 2026).
      ".hs-form " + c + "__info { position: relative; display: inline-block; margin-left: 20px; top: 1px; }" +
      // The panel says this twice and shows it once. Off here, on inside the
      // phone media query, where the tooltip is the one that goes.
      ".hs-form " + c + "__hint { display: none; }" +
      ".hs-form button" + c + "__info-btn { appearance: none; -webkit-appearance: none; display: block; width: 14px; height: 14px; padding: 0; border: 0; border-radius: 50%; background: transparent; color: rgba(12,49,102,0.55); line-height: 0; cursor: pointer; transition: color .15s ease; }" +
      ".hs-form " + c + ":hover button" + c + "__info-btn, .hs-form " + c + "__info:hover button" + c + "__info-btn, .hs-form " + c + "__info.is-open button" + c + "__info-btn { color: " + navy + "; }" +
      ".hs-form button" + c + "__info-btn:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(12,49,102,0.25); }" +
      // Navy card with the highlighter on the link, the one pairing that puts
      // the lime on something legible (10.9:1, where lime as text on white is
      // 1.2:1) — the same trick the "You" badge uses.
      //
      // Anchored to the trigger's left edge rather than centred on it: the
      // name in front of it is whatever the CRM holds, so a centred tooltip
      // would drift with the name's length and could hang off the panel.
      ".hs-form " + c + "__tip { position: absolute; left: -10px; bottom: calc(100% + 9px); z-index: 5; box-sizing: border-box; width: max-content; max-width: 340px; padding: 12px 14px; background: " + navy + "; color: #FFFFFF; border-radius: 10px; font-size: 12.5px; font-weight: 400; line-height: 1.42; text-align: left; white-space: normal; opacity: 0; visibility: hidden; transform: translateY(3px); transition: opacity .13s ease, transform .13s ease, visibility .13s; }" +
      // The pointer, and the bridge that keeps the hover alive across the 9px
      // between the tooltip and the glyph it belongs to.
      '.hs-form ' + c + '__tip::after { content: ""; position: absolute; top: 100%; left: calc(17px - var(--tip-shift, 0px)); border: 6px solid transparent; border-top-color: ' + navy + '; }' +
      '.hs-form ' + c + '__tip::before { content: ""; position: absolute; top: 100%; left: 0; right: 0; height: 9px; }' +
      // Hovering the message side of the panel raises it, not just the glyph
      // (Amrit, 18 Sep 2026). Raised that way it stays inert, from the base
      // rule above: it sits over the Email box it is telling you to retype,
      // and a pointer crossing it on the way up there must not have its click
      // swallowed by a tooltip nobody asked for.
      //
      // This rule deliberately sets no pointer-events of its own. It did once,
      // and adding :not(:has()) to it later pushed it to (0,6,0) against the
      // glyph rule's (0,4,0) — so "none" outranked "auto" even while the glyph
      // was hovered, the tooltip went click-through, and moving onto it
      // dropped the hover and shut it before the clear link could be reached.
      // Stating the default once at the base and only ever raising it here is
      // what keeps the two rules out of each other's way.
      ".hs-form " + c + ":hover:not(:has(" + c + "__cta:hover)) " + c + "__tip { opacity: 1; visibility: visible; transform: none; }" +
      // No pointer-events rules anywhere on the tooltip any more, and that is
      // the fix, not an omission. It used to be inert whenever the panel
      // rather than the glyph had raised it, which meant the only way in was
      // to walk up through the 14px glyph: approach it from the side or from
      // above and the pointer fell straight through, the panel stopped being
      // hovered, and the thing vanished before it could be clicked (Amrit,
      // 20 Sep 2026).
      //
      // Visible now means reachable. `visibility: hidden` already keeps the
      // closed state from catching anything, and because the tooltip is a
      // descendant of the glyph's wrapper, the pointer landing on it from any
      // direction keeps that wrapper hovered and so keeps it open.
      ".hs-form " + c + "__info:hover " + c + "__tip, .hs-form " + c + "__info:focus-within " + c + "__tip, .hs-form " + c + "__info.is-open " + c + "__tip { opacity: 1; visibility: visible; transform: none; }" +
      // Lime, but plain: underlined it read as a marker stroke across the
      // tooltip rather than as a link. The rule comes back on hover so the
      // affordance is still there when it is being reached for.
      ".hs-form button" + c + "__clear { display: inline; vertical-align: baseline; margin: 0; padding: 0; appearance: none; -webkit-appearance: none; border: 0; background: transparent; color: " + lime + "; font: inherit; font-size: 12.5px; font-weight: 700; line-height: 1.3; text-align: left; text-decoration: none; cursor: pointer; }" +
      ".hs-form button" + c + "__clear:hover { text-decoration: underline; text-underline-offset: 2px; }" +
      ".hs-form button" + c + "__clear:focus-visible { outline: none; box-shadow: 0 0 0 3px rgba(215,252,61,0.45); border-radius: 4px; }" +
      // The guardian message is shown by the panel, but its error list has to
      // stay in the field wrapper AND stay displayed: fieldWrapperInvalid()
      // reads the lists inside a wrapper to decide whether a card is finished
      // and skips any that is display:none. Clipped rather than hidden, so the
      // card still counts as unfinished and the alert still announces once.
      ".hs-form .contour-recognition-muted { position: absolute !important; width: 1px !important; height: 1px !important; margin: -1px !important; padding: 0 !important; overflow: hidden !important; clip-path: inset(50%) !important; white-space: nowrap !important; }" +
      // One column below the card's stacking point: beside becomes below, and
      // the button takes the full width so it stays the obvious next move.
      " @media (max-width: 767px) {" +
      " .hs-form " + c + " { margin: 4px 0 0; padding: 15px 20px 18px; flex-basis: 100%; }" +
      // Badge beside the title only. Giving it a column of its own the whole
      // way down would take 42px off a text column that has already been
      // tightened twice; spanning the prose under it costs nothing.
      " .hs-form " + c + " { grid-template-columns: auto minmax(0, 1fr); grid-template-areas: \'badge title\' \'body body\' \'cta cta\' \'note note\' \'hint hint\'; column-gap: 12px; }" +
      // Centred on the title rather than pinned to its top: the title wraps to
      // two lines on a phone, and a top-aligned disc beside a two-line heading
      // sat visibly high (Amrit, 20 Sep 2026).
      " .hs-form " + c + "__badge { width: 30px; height: 30px; margin-right: 0; align-self: center; }" +
      " .hs-form " + c + "__badge svg { width: 17px; height: 17px; }" +
      " .hs-form " + c + "__cta { justify-self: stretch; margin: 15px 0 0; padding-left: 0; border-left: 0; }" +
      " .hs-form button" + c + "__send { width: 100%; justify-content: center; }" +
      // The panel answers the Email box, so on a stacked card it follows the
      // Email box — under the Phone number it put a field the visitor may not
      // even need between the question and the thing it is about (Amrit,
      // 18 Sep 2026). Only the phone is moved: everything else keeps order 0
      // and so keeps DOM order. Both anchors are covered — the top-level
      // fieldset the Student flow lands on, and the group host the Guardian
      // flow lands on.
      " .hs-form fieldset.contour-person-card__row--guardian > .hs_phone { order: 3; }" +
      " .hs-form .contour-person-group-host > .hs_student_phone_number.contour-person-card__row { order: 3; }" +
      " .hs-form " + c + " { order: 2; }" +
      // Tighter set: the same sentence runs to four lines on a phone, so the
      // lines come in and the title comes down with them.
      // The type stays compact; the gaps between the blocks do not. Squeezing
      // both at once ran the question, the offer, the button and the escape
      // hatch together into one grey mass (Amrit, 18 Sep 2026).
      /* The badge and the title share a row here, and only the badge was
         centred in it — the title kept the container's align-items: start, so
         against a 30px disc a one-line title sat about 5px high and the two
         never lined up. Both centre now, at one line or two.

         The gap under the title moves off the title and onto the body. As a
         margin-bottom it was inside the badge's own row, so growing it pushed
         the row taller and dragged the centred badge down with it, which is
         the opposite of lining them up (Amrit, 20 Sep 2026). */
      " .hs-form " + c + "__title { font-size: 15px; margin-bottom: 0; align-self: center; }" +
      " .hs-form " + c + "__body { font-size: 13px; line-height: 1.42; margin-top: 12px; }" +
      // The tooltip goes: there is no hover to open it with, and opened above
      // the glyph it would cover the Email box it is telling you to retype.
      " .hs-form " + c + "__info { display: none; }" +
      " .hs-form " + c + "__hint { display: block; grid-area: hint; margin: 16px 0 0; font-size: 12.5px; line-height: 1.4; color: #6B7C99; }" +
      // Navy, not the tooltip's lime: on the panel's pale wash lime is 1.2:1
      // and unreadable — it only works knocked out of the navy card.
      " .hs-form button" + c + "__clear--inline { margin: 0; color: " + navy + "; text-decoration: underline; text-underline-offset: 2px; }" +
      " }" +
      // A send that did not go through, in the red the form already uses for
      // a blocked field rather than in the navy the offer is written in.
      ".hs-form " + c + "__note { display: block; margin: 12px 0 0; font-size: 13px; line-height: 1.45; font-weight: 600; color: #8A0C22; }";
    document.head.appendChild(style);
  }

  // Only one box is ever checked, so only one panel can exist. Holding the
  // node rather than finding it by wrapper makes moving it between the two
  // email boxes on a flow switch one remove instead of a search of both.
  var studentRecognitionPanelEl = null;
  // What the panel currently says. The form observer re-runs the enforcement
  // pass on every HubSpot re-render, and rebuilding the panel each time would
  // flicker and could pull focus out of the button mid-click.
  var studentRecognitionRenderKey = "";
  // The full width of the person card. Which element that is depends on the
  // flow, because the two email boxes sit at different depths:
  //
  //   Student flow  — email_2 is one of two .hs-form-field children inside a
  //                   top-level fieldset that spans the card, so the fieldset
  //                   is the full-width parent and the panel joins it as a
  //                   third flex child.
  //   Guardian flow — student_email IS the card row, a 50% tile whose parent
  //                   is .contour-person-group-host, so the host is the one
  //                   that spans.
  //
  // Told apart by whether the row the field belongs to is the field's own
  // wrapper. Falls back to the wrapper wherever the card is not built at all
  // (person groups off, or a HubSpot re-render caught mid-flight) — half
  // width, but never detached from the box it belongs to.
  function studentRecognitionAnchor(input) {
    var wrap = fieldWrapper(input);
    var row = input && input.closest ? input.closest("." + PERSON_CARD_ROW_CLASS) : null;
    if (!row) return wrap || (input && input.parentElement) || null;
    if (row !== wrap) return row;
    var host = row.parentElement;
    if (host && host.classList && host.classList.contains("contour-person-group-host")) return host;
    return wrap || row;
  }
  function removeStudentRecognitionPanel() {
    if (studentRecognitionPanelEl && studentRecognitionPanelEl.parentNode) {
      studentRecognitionPanelEl.parentNode.removeChild(studentRecognitionPanelEl);
    }
    studentRecognitionPanelEl = null;
    studentRecognitionRenderKey = "";
  }
  // True when the panel already on screen says exactly this, and is hanging
  // off the right element. A re-render that swapped the card out fails the
  // parent test and rebuilds.
  function studentRecognitionPanelIsCurrent(input, key) {
    return studentRecognitionRenderKey === key &&
      !!studentRecognitionPanelEl &&
      studentRecognitionPanelEl.parentNode === studentRecognitionAnchor(input);
  }
  function studentRecognitionPanel(input) {
    var anchor = studentRecognitionAnchor(input);
    if (!anchor) return null;
    if (studentRecognitionPanelEl && studentRecognitionPanelEl.parentNode === anchor) return studentRecognitionPanelEl;
    removeStudentRecognitionPanel();
    injectStudentRecognitionStyles();
    var panel = document.createElement("div");
    panel.className = STUDENT_RECOGNITION_PANEL_CLASS;
    anchor.appendChild(panel);
    studentRecognitionPanelEl = panel;
    return panel;
  }
  // Every name that reaches the page goes in as text. It comes from a CRM
  // record this visitor only guessed the address of, so it is not ours to
  // trust with markup.
  // "Is this you, <b>Priya Shah</b>?" — the lead and the question mark are
  // plain, the name is the bold part, because the name is the only thing the
  // reader has to check. Built from nodes rather than markup: the name comes
  // off a CRM record whose address this visitor only guessed.
  function studentRecognitionTitle(parent, base, lead, name, tail) {
    var el = document.createElement("span");
    el.className = base + "__title";
    if (lead) el.appendChild(document.createTextNode(lead));
    if (name) {
      var strong = document.createElement("span");
      strong.className = base + "__name";
      strong.textContent = name;
      el.appendChild(strong);
    }
    if (tail) el.appendChild(document.createTextNode(tail));
    parent.appendChild(el);
    return el;
  }
  // An envelope ahead of the label, so the button says what it does before it
  // is read. Inline rather than a font or an image: one fewer request, and it
  // inherits the button's colour.
  function studentRecognitionMailIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 20 20");
    svg.setAttribute("width", "17");
    svg.setAttribute("height", "17");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    rect.setAttribute("x", "2.2"); rect.setAttribute("y", "4.2");
    rect.setAttribute("width", "15.6"); rect.setAttribute("height", "11.6");
    rect.setAttribute("rx", "2.2");
    rect.setAttribute("fill", "none");
    rect.setAttribute("stroke", "currentColor");
    rect.setAttribute("stroke-width", "1.7");
    var flap = document.createElementNS("http://www.w3.org/2000/svg", "path");
    flap.setAttribute("d", "M3.2 5.6 10 10.9l6.8-5.3");
    flap.setAttribute("fill", "none");
    flap.setAttribute("stroke", "currentColor");
    flap.setAttribute("stroke-width", "1.7");
    flap.setAttribute("stroke-linecap", "round");
    flap.setAttribute("stroke-linejoin", "round");
    svg.appendChild(rect);
    svg.appendChild(flap);
    return svg;
  }
  // The "not your account?" escape hatch. It used to be a third line along the
  // bottom of the panel, which spent a row and a rule on the least likely
  // outcome; as a tooltip on the question itself it is one glyph until it is
  // wanted (Amrit, 18 Sep 2026).
  //
  // Opened by hover, by keyboard focus, and by click. Hover alone would hide
  // it from anyone on a touch screen and from anyone tabbing; the click
  // toggle is what makes the clear link inside it reachable at all on a
  // phone. The tooltip is a child of the trigger's wrapper, so moving the
  // pointer up into it keeps the wrapper hovered — and ::before bridges the
  // 9px between them so the hover does not drop out on the way.
  // Both halves of the escape hatch. Which one is on screen is a media query's
  // business, not this function's: the glyph and its tooltip for a pointer,
  // and a plain block under the button on a phone, where there is no hover to
  // open a tooltip with and it would cover the fields anyway (Amrit, 18 Sep
  // 2026). Both are built rather than one picked at build time — the panel is
  // only rebuilt when the verdict changes, so a layout chosen here would be
  // stuck the moment the phone was turned sideways.
  function studentRecognitionEscapeHatch(titleEl, panel, base) {
    studentRecognitionInfo(titleEl, base);
    var hint = document.createElement("span");
    hint.className = base + "__hint";
    hint.appendChild(document.createTextNode(STUDENT_RECOGNITION_ESCAPE_TEXT));
    var clear = document.createElement("button");
    clear.type = "button";
    clear.className = base + "__clear " + base + "__clear--inline";
    clear.textContent = STUDENT_RECOGNITION_CLEAR_LABEL;
    clear.addEventListener("click", function () {
      clearStudentRecognitionIdentity();
    });
    hint.appendChild(clear);
    hint.appendChild(document.createTextNode("."));
    panel.appendChild(hint);
    return hint;
  }
  function studentRecognitionInfo(parent, base) {
    var wrap = document.createElement("span");
    wrap.className = base + "__info";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = base + "__info-btn";
    btn.appendChild(studentRecognitionInfoIcon());
    btn.setAttribute("aria-label", "Not you?");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-describedby", STUDENT_RECOGNITION_TIP_ID);
    var tip = document.createElement("span");
    tip.className = base + "__tip";
    tip.id = STUDENT_RECOGNITION_TIP_ID;
    tip.setAttribute("role", "tooltip");
    tip.appendChild(document.createTextNode(STUDENT_RECOGNITION_ESCAPE_TEXT));
    var clear = document.createElement("button");
    clear.type = "button";
    clear.className = base + "__clear";
    clear.textContent = STUDENT_RECOGNITION_CLEAR_LABEL;
    clear.addEventListener("click", function () {
      clearStudentRecognitionIdentity();
    });
    tip.appendChild(clear);
    tip.appendChild(document.createTextNode("."));
    btn.addEventListener("click", function () {
      var open = wrap.classList.toggle("is-open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) {
        positionStudentRecognitionTip(tip);
        // Tap anywhere else to dismiss. Bound only while it is open, and on
        // the next frame so the click that opened it does not close it again.
        setTimeout(function () {
          document.addEventListener("click", function close(e) {
            if (wrap.contains(e.target)) return;
            document.removeEventListener("click", close);
            wrap.classList.remove("is-open");
            btn.setAttribute("aria-expanded", "false");
          });
        }, 0);
      }
    });
    // Measured on the way in, for hover and for keyboard alike.
    wrap.addEventListener("mouseenter", function () { positionStudentRecognitionTip(tip); });
    wrap.addEventListener("focusin", function () { positionStudentRecognitionTip(tip); });
    wrap.appendChild(btn);
    wrap.appendChild(tip);
    parent.appendChild(wrap);
    // The panel opens it too, so the panel has to measure it too — entering
    // over the body text never crosses the glyph. parent is already in the
    // panel by the time this runs, so closest() finds it.
    var panel = parent.closest ? parent.closest("." + STUDENT_RECOGNITION_PANEL_CLASS) : null;
    if (panel) panel.addEventListener("mouseenter", function () { positionStudentRecognitionTip(tip); });
    return wrap;
  }
  // The tooltip hangs off a glyph that sits after a name of unknown length,
  // so on a narrow card it can start past the point where 260px still fits —
  // it ran off the right edge on a phone. Rather than a second, arrow-less
  // layout at a breakpoint, it is measured against the panel on the way in
  // and slid back inside; the arrow takes the same shift the other way so it
  // stays over the glyph it belongs to.
  //
  // margin-left rather than transform: the open/close transition owns
  // transform, and an inline one would kill the animation.
  function positionStudentRecognitionTip(tip) {
    var panel = studentRecognitionPanelEl;
    if (!panel || !tip.getBoundingClientRect) return;
    tip.style.marginLeft = "";
    tip.style.removeProperty("--tip-shift");
    // visibility: hidden still lays out, so this measures correctly while
    // the tooltip is closed.
    var pb = panel.getBoundingClientRect();
    var tb = tip.getBoundingClientRect();
    var gap = 10;
    var shift = 0;
    if (tb.right > pb.right - gap) shift = (pb.right - gap) - tb.right;
    if (tb.left + shift < pb.left + gap) shift = (pb.left + gap) - tb.left;
    shift = Math.round(shift);
    if (!shift) return;
    tip.style.marginLeft = shift + "px";
    tip.style.setProperty("--tip-shift", shift + "px");
  }
  // Wipes the contact details and the saved draft, then puts the cursor back
  // in the email box. Deliberately stops at the contact card: the subjects,
  // year level and campus below it were never the thing in dispute, and
  // throwing them away to correct an email address would be its own bug
  // report. clearDraft() goes too, or a reload would hand the old identity
  // straight back.
  function clearStudentRecognitionIdentity() {
    PERSON_GROUPS.forEach(function (group) {
      group.fields.forEach(function (config) {
        clearContactFieldValue(config.selector);
      });
    });
    clearDraft();
    var input = studentRecognitionInput();
    refreshStudentRecognition(false);
    syncFieldErrorAria();
    if (input && input.focus) input.focus();
  }
  // The phone boxes are the reason this is not a one-liner: the visible box
  // is .contour-phone-proxy and the submitted box is the real input behind
  // it, and the proxy is the sole source — clearing only the named field
  // would leave the digits on screen.
  function clearContactFieldValue(selector) {
    var el = q(selector);
    if (!el) return;
    var wrap = fieldWrapper(el);
    var nodes = [el];
    if (wrap) {
      Array.prototype.forEach.call(wrap.querySelectorAll(".contour-phone-proxy"), function (node) {
        if (nodes.indexOf(node) === -1) nodes.push(node);
      });
    }
    nodes.forEach(function (node) {
      if (!node.value) return;
      node.value = "";
      node.dispatchEvent(new Event("input", { bubbles: true }));
      node.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }
  // The ring is drawn by the icon rather than by the button's border, so the
  // glyph and the circle around it stay one shape at 16px instead of a letter
  // rattling around inside a box.
  function studentRecognitionInfoIcon() {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("width", "14");
    svg.setAttribute("height", "14");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    var ring = document.createElementNS(ns, "circle");
    ring.setAttribute("cx", "8"); ring.setAttribute("cy", "8"); ring.setAttribute("r", "7");
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", "currentColor");
    ring.setAttribute("stroke-width", "1.4");
    var dot = document.createElementNS(ns, "circle");
    dot.setAttribute("cx", "8"); dot.setAttribute("cy", "4.85"); dot.setAttribute("r", "0.95");
    dot.setAttribute("fill", "currentColor");
    var stem = document.createElementNS(ns, "path");
    stem.setAttribute("d", "M8 7.3v4.3");
    stem.setAttribute("fill", "none");
    stem.setAttribute("stroke", "currentColor");
    stem.setAttribute("stroke-width", "1.6");
    stem.setAttribute("stroke-linecap", "round");
    svg.appendChild(ring);
    svg.appendChild(dot);
    svg.appendChild(stem);
    return svg;
  }
  // The same 32px disc the prefill banner wears at js/form1.js:4334, because
  // the two are the same kind of thing standing in the same place: a card that
  // says we already know something about you, with a title, a line of prose
  // and a way out. Deliberately NOT the banner's tick — a tick means done, and
  // this panel has done nothing yet; it is asking (Amrit, 19 Sep 2026). A
  // person mark says "we matched a record", which is what is actually true.
  // Neutral until the alarm is up, whatever the verdict. --warning is the
  // raised state now, not the guardian's permanent costume.
  /* One line of body or more than one. A two-line panel (title plus a body
     that fits on one line) puts its midline within a few pixels of the title,
     so the badge is centred there; anything taller and it goes back to the
     title, because the midline of a four-line panel is the middle of a
     sentence (Amrit, 20 Sep 2026).

     Width decides how the body wraps, so this re-runs on resize. The class is
     only written when it actually changes: the form's MutationObserver watches
     this subtree, and an unconditional write would wake it on every pass. */
  function syncStudentRecognitionBadgeAlignment() {
    var panel = studentRecognitionPanelEl;
    if (!panel || !panel.getBoundingClientRect) return;
    var body = panel.querySelector("." + STUDENT_RECOGNITION_PANEL_CLASS + "__body");
    var compact = false;
    if (body) {
      var cs = window.getComputedStyle ? window.getComputedStyle(body) : null;
      var lh = cs ? parseFloat(cs.lineHeight) : NaN;
      // line-height: normal reports as "normal"; 1.4 is close enough to pick
      // one line from two.
      if (!lh || isNaN(lh)) lh = (cs ? parseFloat(cs.fontSize) : 13.5) * 1.4;
      compact = body.getBoundingClientRect().height <= lh * 1.5;
    }
    var cls = STUDENT_RECOGNITION_PANEL_CLASS + "--compact";
    if (panel.classList.contains(cls) === compact) return;
    panel.classList.toggle(cls, compact);
  }
  var studentRecognitionResizeBound = false;
  function bindStudentRecognitionResize() {
    if (studentRecognitionResizeBound || typeof window.addEventListener !== "function") return;
    studentRecognitionResizeBound = true;
    var timer = null;
    window.addEventListener("resize", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(syncStudentRecognitionBadgeAlignment, 120);
    });
  }
  function studentRecognitionPanelClass(variant, raised) {
    var cls = STUDENT_RECOGNITION_PANEL_CLASS;
    if (variant) cls += " " + STUDENT_RECOGNITION_PANEL_CLASS + "--" + variant;
    if (raised) cls += " " + STUDENT_RECOGNITION_PANEL_CLASS + "--warning";
    return cls;
  }
  function studentRecognitionBadge(panel, base, variant) {
    var badge = document.createElement("span");
    badge.className = base + "__badge" + (variant ? " " + base + "__badge--" + variant : "");
    badge.setAttribute("aria-hidden", "true");
    badge.appendChild(studentRecognitionBadgeIcon(
      variant === "muted" ? "search" : "person"));
    panel.appendChild(badge);
    return badge;
  }
  /* A person with a mark beside them, in the shapes Material Symbols uses:
     person_check when we found the visitor's own record, person_alert when we
     found a grown-up's, person_search when we could not look. Drawn here
     rather than pulled in as a font, in the same 1.9 stroke as the mail and
     info glyphs already in this panel, so the three sit together. The person
     is shifted left of centre to make room for the mark. */
  // Material Symbols "person_raised_hand", FILL1 (Apache 2.0), used as
  // shipped, on
  // the "That's me" button only. The discs all wear the same filled person:
  // the badge says whose record we found, and the colour and the panel around
  // it say what that means (Amrit, 20 Sep 2026).
  var STUDENT_RECOGNITION_HAND_PATH = "M80-40v-80h800v80H80Zm80-120v-240q-33-54-51-114.5T91-638q0-61 15.5-120T143-874q8-21 26-33.5t40-12.5q31 0 53 21t18 50l-11 91q-6 48 8.5 91t43.5 75.5q29 32.5 70 52t89 19.5q60 0 120.5 12.5T706-472q45 23 69.5 58.5T800-326v166H400v-37q0-34 23-58.5t57-24.5h160v-80H480q-67 0-113.5 48T320-197v37H160Zm207-447q-47-47-47-113t47-113q47-47 113-47t113 47q47 47 47 113t-47 113q-47 47-113 47t-113-47Z";
  function studentRecognitionBadgeIcon(kind) {
    var ns = "http://www.w3.org/2000/svg";
    if (kind === "hand") {
      var hand = document.createElementNS(ns, "svg");
      hand.setAttribute("viewBox", "0 -960 960 960");
      // 15, not the 17 the drawn glyphs take: Material's artwork runs to the
      // edge of its own box where mine leave a margin, so at a matched number
      // the hand sat visibly larger inside the same disc.
      hand.setAttribute("width", "15");
      hand.setAttribute("height", "15");
      hand.setAttribute("aria-hidden", "true");
      hand.setAttribute("focusable", "false");
      var hp = document.createElementNS(ns, "path");
      hp.setAttribute("d", STUDENT_RECOGNITION_HAND_PATH);
      hp.setAttribute("fill", "currentColor");
      hand.appendChild(hp);
      return hand;
    }
    var svg = document.createElementNS(ns, "svg");
    /* Centring these is arithmetic, not eyeballing, and the box is not the
       glyph. The filled person runs y 4.2 to 17.7, so its own middle is 10.95
       against a box whose middle is 10 — a whole unit low, which inside a
       32px disc is a visible drift. The person-and-mark shapes run y 2.35 to
       18.15 once their 1.9 stroke is counted, middle 10.25.

       Raising the viewBox's origin by that difference slides the artwork up
       by exactly the amount it was out, and leaves the box itself alone for
       the flex centring to handle (Amrit, 20 Sep 2026). Material's hand is
       already centred in its own box and takes no correction. */
    svg.setAttribute("viewBox", "0 " + (kind === "person" ? "0.95" : "0.25") + " 20 20");
    svg.setAttribute("width", "17");
    svg.setAttribute("height", "17");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    function stroke(node) {
      node.setAttribute("fill", "none");
      node.setAttribute("stroke", "currentColor");
      node.setAttribute("stroke-width", "1.9");
      node.setAttribute("stroke-linecap", "round");
      node.setAttribute("stroke-linejoin", "round");
      svg.appendChild(node);
      return node;
    }
    function circle(cx, cy, r) {
      var el = document.createElementNS(ns, "circle");
      el.setAttribute("cx", cx); el.setAttribute("cy", cy); el.setAttribute("r", r);
      return el;
    }
    function path(d) {
      var el = document.createElementNS(ns, "path");
      el.setAttribute("d", d);
      return el;
    }
    // No mark beside them, so the person sits centred and solid: the disc is
    // already the container, and a filled silhouette inside it reads as one
    // shape at 17px where an outline plus a tick read as clutter (Amrit,
    // 20 Sep 2026).
    if (kind === "person") {
      var head = circle("10", "7.3", "3.1");
      head.setAttribute("fill", "currentColor");
      svg.appendChild(head);
      var body = path("M10 11.7c3.2 0 5.8 2.1 5.8 4.9 0 0.6-0.5 1.1-1.1 1.1H5.3c-0.6 0-1.1-0.5-1.1-1.1 0-2.8 2.6-4.9 5.8-4.9z");
      body.setAttribute("fill", "currentColor");
      svg.appendChild(body);
      return svg;
    }
    stroke(circle("7.7", "6.2", "2.9"));
    stroke(path("M2.4 16.3c0-2.9 2.4-4.7 5.3-4.7 0.7 0 1.4 0.1 2 0.3"));
    if (kind === "alert") {
      stroke(path("M15.4 9.7v3.5"));
      var dot = circle("15.4", "16.1", "1");
      dot.setAttribute("fill", "currentColor");
      svg.appendChild(dot);
    } else if (kind === "search") {
      stroke(circle("14.4", "13.4", "2.5"));
      stroke(path("M16.3 15.3l1.9 1.9"));
    } else {
      stroke(path("M12.2 14.1l1.9 1.9 3.6-3.8"));
    }
    return svg;
  }
  // The one-click version of "choose I'm a parent or guardian above". Only
  // ever offered on the Student flow — on the Guardian flow the switch has
  // already happened and the address is simply in the wrong box.
  function switchToGuardianContactType() {
    var radios = qAll(FIELD_SELECTORS.contactType);
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].value === "Guardian" || radios[i].value === "Parent") {
        setCheckboxChecked(radios[i], true);
        return true;
      }
    }
    return false;
  }
  function studentRecognitionLine(parent, className, text) {
    var el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    parent.appendChild(el);
    return el;
  }
  // The guardian verdict. Shown as a panel so it reads the same as the offer
  // and gets the same full width, with aria-hidden because the error list in
  // the field is already announcing the identical sentence.
  function renderStudentRecognitionGuardianPanel(input) {
    var raised = studentRecognitionIsRaised(studentRecognitionValue(input));
    var key = "guardian|" + (isGuardianContactType() ? "g" : "s") + "|" + (raised ? "r" : "q");
    if (studentRecognitionPanelIsCurrent(input, key)) return;
    var panel = studentRecognitionPanel(input);
    if (!panel) return;
    studentRecognitionRenderKey = key;
    panel.textContent = "";
    panel.className = studentRecognitionPanelClass("", raised);
    panel.removeAttribute("role");
    // The panel itself must stay exposed now that it can hold a button: a
    // focusable control inside aria-hidden is reachable by tab and invisible
    // to the screen reader that lands on it. So the hiding moves down onto the
    // words instead, which are the only part the field's own error list is
    // already reading out.
    panel.removeAttribute("aria-hidden");
    var base = STUDENT_RECOGNITION_PANEL_CLASS;
    studentRecognitionBadge(panel, base, "warning");
    studentRecognitionTitle(panel, base, STUDENT_RECOGNITION_GUARDIAN_TITLE, "", "").setAttribute("aria-hidden", "true");
    studentRecognitionLine(panel, base + "__body", studentRecognitionGuardianBody()).setAttribute("aria-hidden", "true");
    // Student flow only. On the Guardian flow this button would switch the
    // form to the state it is already in, which is why the render key carries
    // the flow — the panel is rebuilt when it changes and the button goes.
    if (!isGuardianContactType()) {
      var actions = document.createElement("div");
      actions.className = base + "__cta";
      var swap = document.createElement("button");
      swap.type = "button";
      swap.className = base + "__send " + base + "__send--switch";
      // The badge's own glyph, deliberately this time: the button is the
      // answer to the badge, and repeating the mark ties them together
      // (Amrit, 20 Sep 2026).
      swap.appendChild(studentRecognitionBadgeIcon("hand"));
      swap.appendChild(document.createElement("span")).textContent = "That's me";
      swap.addEventListener("click", function () {
        if (!switchToGuardianContactType()) return;
        // setCheckboxChecked ticks the radio inside asProgrammaticEdit, and
        // onContactTypeChange ignores programmatic ticks on purpose — so the
        // refresh that normally follows a flow switch never runs, and the
        // block stayed up over a box that is no longer the student's. Stood
        // down here by hand, then again once HubSpot has swapped the
        // dependent group in and student_email actually exists.
        refreshStudentRecognition(false);
        syncFieldErrorAria();
        setTimeout(function () {
          refreshStudentRecognition(false);
          syncFieldErrorAria();
        }, 260);
      });
      actions.appendChild(swap);
      panel.appendChild(actions);
    }
  }
  // The check could not be reached. It blocks, so it has to say so and it has
  // to offer a way forward — the stored "unknown" is what stops every later
  // pass from re-asking, so clearing it is what makes the retry a retry.
  function renderStudentRecognitionUnknownPanel(input, value) {
    var raised = studentRecognitionIsRaised(value);
    var key = "unknown|" + value + "|" + (studentRecognitionPending[value] ? "busy" : "idle") + "|" + (raised ? "r" : "q");
    if (studentRecognitionPanelIsCurrent(input, key)) return;
    var panel = studentRecognitionPanel(input);
    if (!panel) return;
    studentRecognitionRenderKey = key;
    panel.textContent = "";
    panel.className = studentRecognitionPanelClass("muted", raised);
    panel.removeAttribute("aria-hidden");
    panel.setAttribute("role", "status");
    var base = STUDENT_RECOGNITION_PANEL_CLASS;
    var busy = !!studentRecognitionPending[value];
    studentRecognitionBadge(panel, base, "muted");
    studentRecognitionTitle(panel, base, "We couldn't check that address", "", "");
    studentRecognitionLine(panel, base + "__body", featureEnabled("blockOnUnresolvedEmailCheck")
      ? "Our records didn't answer just now. Try again, you'll need this before you can submit."
      : "Our records didn't answer just now. You can try again, or carry on and we'll sort it out our end.");
    var actions = document.createElement("div");
    actions.className = base + "__cta";
    var retry = document.createElement("button");
    retry.type = "button";
    retry.className = base + "__send " + base + "__send--quiet";
    retry.textContent = busy ? "Checking\u2026" : "Try again";
    retry.disabled = busy;
    retry.addEventListener("click", function () {
      // Start the lookup before redrawing, not after: lookupStudentRecognition
      // sets the pending entry synchronously, and that entry is what the
      // render key reads to draw the disabled "Checking…" state. Clearing the
      // stored verdict first instead would take the panel off screen for the
      // length of the round trip.
      var request = lookupStudentRecognition(value, true);
      refreshStudentRecognition(false);
      request.then(function () {
        var current = studentRecognitionInput();
        if (!current || studentRecognitionValue(current) !== value) return;
        refreshStudentRecognition(true);
        syncFieldErrorAria();
      });
    });
    actions.appendChild(retry);
    panel.appendChild(actions);
  }
  function renderStudentRecognitionPanel(input, value, verdict) {
    var raised = studentRecognitionIsRaised(value);
    var key = ["student", value, studentRecognitionSendState[value] || "idle", verdict.canSendLink ? "1" : "0", verdict.fullName, raised ? "r" : "q"].join("|");
    if (studentRecognitionPanelIsCurrent(input, key)) return;
    var panel = studentRecognitionPanel(input);
    if (!panel) return;
    studentRecognitionRenderKey = key;
    panel.textContent = "";
    panel.className = studentRecognitionPanelClass("", raised);
    panel.removeAttribute("aria-hidden");
    // Announced, not shouted: the offer is not a validation failure.
    panel.setAttribute("role", "status");
    var base = STUDENT_RECOGNITION_PANEL_CLASS;
    var sendState = studentRecognitionSendState[value] || "idle";
    // A matched record with no name is common — a third of them carry no
    // firstname at all — so the greeting degrades to something that still
    // makes sense rather than addressing an empty string.
    if (sendState === "sent") {
      studentRecognitionBadge(panel, base, "sent");
      studentRecognitionEscapeHatch(studentRecognitionTitle(panel, base, "Check your inbox", "", ""), panel, base);
      // The address is the one thing worth re-reading in that sentence: it is
      // how someone catches a typo before they go hunting an inbox that will
      // never receive it. Built as nodes rather than markup because the line
      // helper sets textContent, and an address is user input.
      var sentLine = studentRecognitionLine(panel, base + "__body", "Your link is on its way to ");
      var sentAddress = document.createElement("strong");
      sentAddress.textContent = value;
      sentLine.appendChild(sentAddress);
      sentLine.appendChild(document.createTextNode(". Open it to carry on where you left off."));
      return;
    }

    var titleEl;
    studentRecognitionBadge(panel, base, "");
    if (verdict.fullName) {
      titleEl = studentRecognitionTitle(panel, base, "Is this you, ", verdict.fullName, "?");
    } else {
      titleEl = studentRecognitionTitle(panel, base, "We know this email", "", "");
    }
    studentRecognitionEscapeHatch(titleEl, panel, base);
    if (!verdict.canSendLink) {
      // A student record with no add_subjects_url on it. There is nothing to
      // send, so the panel stops promising one and hands them to the team.
      studentRecognitionLine(panel, base + "__body", "We've got your record here already, so this address can't start a new sign-up. Email hello@contoureducation.com.au and we'll sort it out.");
      return;
    }
    studentRecognitionLine(panel, base + "__body", "We already have your record saved with us. To add more subjects or update stored details, use the link in your email to continue with your pre-filled form.");

    var actions = document.createElement("div");
    actions.className = base + "__cta";
    var button = document.createElement("button");
    // Not a submit: inside a form, a bare <button> submits it.
    button.type = "button";
    button.className = base + "__send";
    button.appendChild(studentRecognitionMailIcon());
    var buttonLabel = document.createElement("span");
    buttonLabel.textContent = sendState === "sending" ? "Sending…" : "Email my link";
    button.appendChild(buttonLabel);
    button.disabled = sendState === "sending";
    button.addEventListener("click", function () {
      sendStudentRecognitionLink(input, value);
    });
    actions.appendChild(button);
    panel.appendChild(actions);

    if (sendState === "failed") {
      studentRecognitionLine(panel, base + "__note", "That didn't send. Try again, or email hello@contoureducation.com.au.");
    }
  }
  function sendStudentRecognitionLink(input, value) {
    if (studentRecognitionSendState[value] === "sending") return;
    studentRecognitionSendState[value] = "sending";
    refreshStudentRecognition(false);
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, STUDENT_RECOGNITION_TIMEOUT_MS) : null;
    // The address only. The endpoint resolves the record itself — a record id
    // chosen by the browser would let anyone have any student's link mailed.
    fetch(SEND_LINK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: value }),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      studentRecognitionSendState[value] = data && data.sent ? "sent" : "failed";
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      console.warn("Contour Form 1 logic: send link failed:", err);
      studentRecognitionSendState[value] = "failed";
    }).then(function () {
      refreshStudentRecognition(false);
      syncFieldErrorAria();
    });
  }
  /* Raises the field's error list so the section card counts this box as
     unfinished and the alert announces once, with a choice about whether the
     box also turns red.

     Loud is for the guardian verdict, where the address really is in the wrong
     field and the red box is the point. Quiet is for the student verdict and
     for a check that could not run: both block the submit, but neither is the
     visitor having made a mistake, and the panel underneath is already saying
     the whole thing at full width. The list is clipped either way — see the
     note beside .contour-recognition-muted for why it cannot simply be
     hidden. */
  function markStudentRecognitionBlocked(input, message, loud) {
    var list = ensureContourError(input, STUDENT_RECOGNITION_ERROR_CLASS, message);
    var label = list && list.querySelector(".hs-error-msg");
    // Only when it differs: assigning textContent replaces the text node even
    // for an identical string, and that childList mutation wakes the form
    // observer, which runs this pass again, which writes it again.
    if (label && label.textContent !== message) label.textContent = message;
    if (list) list.classList.add("contour-recognition-muted");
    if (loud) {
      showContourError(input, STUDENT_RECOGNITION_ERROR_CLASS);
    } else {
      showErrorList(list);
    }
    return list;
  }
  // The single place that decides what the box is showing. Called after every
  // verdict, every send, and every flow switch, so a message raised against an
  // address that is no longer in that box never outlives it.
  function refreshStudentRecognition(showErrors) {
    // Both boxes are cleaned, not just the one in play: switching flow moves
    // which of them holds the student's address, and the one left behind must
    // not keep a panel raised under a label that no longer means the student.
    [FIELD_SELECTORS.emailTemp, FIELD_SELECTORS.studentEmail].forEach(function (selector) {
      var node = q(selector);
      if (node && node !== studentRecognitionInput()) clearContourError(node, STUDENT_RECOGNITION_ERROR_CLASS);
    });
    var input = studentRecognitionInput();
    if (!input) {
      removeStudentRecognitionPanel();
      return;
    }
    var value = studentRecognitionValue(input);
    var verdict = studentRecognitionCheckable(value) ? studentRecognitionVerdict(value) : null;

    if (!verdict || verdict.status === "clear") {
      if (studentRecognitionRaisedFor === value) studentRecognitionRaisedFor = "";
      clearContourError(input, STUDENT_RECOGNITION_ERROR_CLASS);
      removeStudentRecognitionPanel();
      return;
    }
    if (verdict.status === "unknown") {
      // Quietly either way: a failed network call is not the visitor getting
      // something wrong, and a red box saying so would blame them for our
      // outage. Whether it also bars the submit is the flag's call; when it
      // does not, no error list is raised at all, so the card still counts as
      // finished and the summary stays silent.
      if (featureEnabled("blockOnUnresolvedEmailCheck")) {
        markStudentRecognitionBlocked(input, "We couldn't check this address. Try again before you submit.", studentRecognitionIsRaised(value));
      } else {
        clearContourError(input, STUDENT_RECOGNITION_ERROR_CLASS);
      }
      renderStudentRecognitionUnknownPanel(input, value);
      syncStudentRecognitionBadgeAlignment();
      return;
    }
    if (verdict.status === "guardian") {
      // The flow can switch under a standing message, so the text is re-read
      // rather than left as whatever it said when the list was built.
      markStudentRecognitionBlocked(input, studentRecognitionGuardianMessage(), studentRecognitionIsRaised(value));
      renderStudentRecognitionGuardianPanel(input);
      syncStudentRecognitionBadgeAlignment();
      return;
    }
    // status === "student": a block now, not just an offer — the only way on
    // from here is the pre-fill link. Marked quietly for the same reason the
    // unknown case is: the panel beneath the box is full width and says the
    // whole thing, and a red box on top of it would read as "you typed your
    // own address wrong".
    markStudentRecognitionBlocked(input, "We already have your record. Use the link we email you.", studentRecognitionIsRaised(value));
    renderStudentRecognitionPanel(input, value, verdict);
    syncStudentRecognitionBadgeAlignment();
  }
  function checkStudentRecognitionOnBlur() {
    var input = studentRecognitionInput();
    if (!input) return;
    var value = studentRecognitionValue(input);
    if (!studentRecognitionCheckable(value)) {
      refreshStudentRecognition(false);
      return;
    }
    lookupStudentRecognition(value, true).then(function () {
      // Typed on since leaving: whatever is in the box now owns the verdict,
      // and its own blur will ask for it.
      var current = studentRecognitionInput();
      if (!current || studentRecognitionValue(current) !== value) return;
      refreshStudentRecognition(true);
      syncFieldErrorAria();
    });
  }
  // Submit can beat the first verdict: Enter inside the box, or a quick click
  // after a paste. The submission is held for the outstanding lookup, then
  // re-issued — a clear address goes straight through on the retry.
  function studentRecognitionPendingGate(e) {
    if (!studentRecognitionEnabled()) return;
    var input = studentRecognitionInput();
    if (!input) return;
    var value = studentRecognitionValue(input);
    if (!studentRecognitionCheckable(value)) return;
    if (studentRecognitionVerdict(value)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    markSubmitBusy(true);
    lookupStudentRecognition(value, false).then(function () {
      markSubmitBusy(false);
      refreshStudentRecognition(true);
      syncFieldErrorAria();
      if (studentRecognitionIsValid()) {
        if (typeof formRoot.requestSubmit === "function") {
          formRoot.requestSubmit();
        } else {
          var button = submitButtonEl();
          if (button) button.click();
        }
        return;
      }
      // The verdict can land a second after the click, by which time the caret
      // may have moved on. Always scroll to the reason the submit did nothing,
      // but only take focus if nothing else holds it.
      var current = studentRecognitionInput();
      if (!current) return;
      // Same press, the verdict just landed late. It has to raise the alarm
      // itself: the validator's showError never ran for this attempt.
      studentRecognitionRaisedFor = studentRecognitionValue(current);
      refreshStudentRecognition(true);
      var wrap = fieldWrapper(current) || current;
      var active = document.activeElement;
      var caretIsFree = !active || active === document.body || active.type === "submit" || active.tagName === "BUTTON";
      reportFieldError(wrap, caretIsFree ? current : null);
      showFormErrorSummary([wrap]);
    });
  }
  /* A reload blurs nothing. The address comes back into the box — the browser
     restores it, or the local draft does — but every verdict this file holds
     lived in memory and went with the page, so a check that had already run
     reads as never having run. Nothing would ask again until the visitor
     happened to focus the box and leave it, which they have no reason to do:
     the field already looks answered.

     So whenever an address is sitting in the box with no verdict against it,
     resolve it, rather than waiting for a blur that is not coming. Run from
     the enforcement pass, which fires at init and on every re-render; the
     per-address memo makes the repeat passes free, and the render key above
     means a settled panel is not rebuilt. A box the visitor is typing in is
     left alone — its own blur owns it. */
  function autoCheckStudentRecognition() {
    if (!studentRecognitionEnabled()) return;
    var input = studentRecognitionInput();
    if (!input || document.activeElement === input) return;
    var value = studentRecognitionValue(input);
    if (!studentRecognitionCheckable(value)) return;
    // Answered already, or the answer is on its way: just make sure what is on
    // screen still matches it, since a re-render can take the panel with it.
    if (studentRecognitionVerdict(value) || studentRecognitionPending[value]) {
      refreshStudentRecognition(true);
      return;
    }
    lookupStudentRecognition(value, false).then(function () {
      var current = studentRecognitionInput();
      if (!current || studentRecognitionValue(current) !== value) return;
      refreshStudentRecognition(true);
      syncFieldErrorAria();
    });
  }
  // Called from init() ahead of the first registerSubmitValidator(), so this
  // capture listener sits before runSubmitGate and holds the submit before the
  // gate has marked the form busy or cleared the draft.
  function bindStudentRecognitionPendingGate() {
    if (!formRoot || studentRecognitionPendingGateBound || !studentRecognitionEnabled()) return;
    studentRecognitionPendingGateBound = true;
    formRoot.addEventListener("submit", studentRecognitionPendingGate, true);
  }
  function enforceStudentEmailRecognition() {
    if (!studentRecognitionEnabled()) return;
    if (!studentRecognitionContactTypeBound) {
      studentRecognitionContactTypeBound = true;
      // Switching flow moves which box is the student's. The verdicts are kept
      // — they are per address, not per box — but what is on screen is redrawn
      // against the box that now holds it.
      onContactTypeChange(function () {
        refreshStudentRecognition(false);
      });
    }
    // Both boxes are bound whether or not they are in play right now: which
    // one counts is decided when the event fires, student_email is not in the
    // DOM until the Guardian flow is chosen, and HubSpot swaps nodes on
    // re-render. The observer brings each fresh node back through here.
    [FIELD_SELECTORS.emailTemp, FIELD_SELECTORS.studentEmail].forEach(function (selector) {
      var input = q(selector);
      if (!input || input.getAttribute(STUDENT_RECOGNITION_BOUND_ATTR) === "1") return;
      input.setAttribute(STUDENT_RECOGNITION_BOUND_ATTR, "1");
      input.addEventListener("blur", function () {
        checkStudentRecognitionOnBlur();
      });
      input.addEventListener("input", function () {
        // Typing takes the message away; it comes back on the way out. This is
        // also the "not me" exit — a different address is the whole answer, so
        // there is no dismiss button to get wrong.
        clearContourError(input, STUDENT_RECOGNITION_ERROR_CLASS);
        removeStudentRecognitionPanel();
      });
    });
    if (formRoot && !studentRecognitionGateBound) {
      studentRecognitionGateBound = true;
      registerSubmitValidator({
        isValid: studentRecognitionIsValid,
        showError: function () {
          var current = studentRecognitionInput();
          if (!current) return;
          // The one place the alarm goes up. Blur alone leaves it down.
          studentRecognitionRaisedFor = studentRecognitionValue(current);
          refreshStudentRecognition(true);
          reportFieldError(fieldWrapper(current) || current, current);
        },
        anchor: function () {
          var current = studentRecognitionInput();
          return current ? fieldWrapper(current) || current : null;
        }
      });
    }
    bindStudentRecognitionPendingGate();
    bindStudentRecognitionResize();
    autoCheckStudentRecognition();
  }

  /* =========================================================
     DUPLICATE EMAIL GUARD — PARKED (Amrit, 20 Aug 2026)
     -----------------------------------------------------------
     Kept in full and commented out rather than deleted. The team has put the
     frontend blocking on hold: too many edge cases resolve wrong in a check
     that can only say "already registered", so deduplication moves to the
     backend, and this comes back as part of a friendlier enhancement —
     when the address is found, offer to email the person their pre-fill
     link (built from the HubSpot record ID the match returned) so they can
     add subjects through the landing page instead of being turned away
     (Akshay, Slack). Until then the form does no HubSpot cross-checking of
     email fields at all; the format validation above stays as it is.

     What the parked version does: checks every box holding the address of a
     person the submission would create — email_2 and student_email on the
     Student flow, student_email only on the Guardian flow, since a guardian
     registering a sibling is entitled to come back — against the contact
     `email` property alone, via the prefetch function's /exists route.
     Verdicts are cached per address, network failures fail open, a submit
     that beats the first lookup is held and resolved, and ?student_id= is
     the one exemption. Reinstating it means uncommenting this block, its
     two enforceDuplicateEmailValidation() calls (the form observer and
     init()), and the duplicateEmailCheck feature flag.
     ========================================================= */
  // var DUPLICATE_EMAIL_ERROR_CLASS = "contour-duplicate-email-error";
  // var DUPLICATE_EMAIL_BOUND_ATTR = "data-contour-duplicate-check";
  // // guardianFlow: whether the box still holds a checkable address once the
  // // Guardian flow is chosen. Only email_2 changes hands — it is the student's
  // // own address on the Student flow and the guardian's on the Guardian one.
  // var DUPLICATE_EMAIL_SLOTS = [{
  // key: "own",
  // selector: FIELD_SELECTORS.emailTemp,
  // guardianFlow: false,
  // message: "This email is already registered with us. Please use the personalised sign-up link we sent you, or contact our team."
  // }, {
  // key: "student",
  // selector: FIELD_SELECTORS.studentEmail,
  // guardianFlow: true,
  // message: "This student email is already registered with us. Please use the personalised sign-up link we sent you, or contact our team."
  // }];
  // var duplicateEmailResults = {};
  // var duplicateEmailPending = {};
  // var duplicateEmailGatesBound = {};
  // var duplicateEmailPendingGateBound = false;
  // var duplicateEmailContactTypeBound = false;
  // function duplicateEmailCheckEnabled() {
  // if (!featureEnabled("duplicateEmailCheck") || !PREFETCH_ENDPOINT) return false;
  // return getUrlParam(STUDENT_ID_PARAM).trim() === "";
  // }
  // // The box this slot names, but only while it is in play: on the page, on
  // // screen, and holding an address this flow is meant to check.
  // function duplicateEmailSlotInput(slot) {
  // if (!duplicateEmailCheckEnabled()) return null;
  // if (isGuardianContactType() && !slot.guardianFlow) return null;
  // var input = q(slot.selector);
  // if (!input) return null;
  // // student_email lives in the Contact Type dependent group: HubSpot leaves
  // // it on the page for a moment after the flow switches away from it.
  // var wrap = fieldWrapper(input);
  // if (wrap && !isFieldWrapVisible(wrap)) return null;
  // return input;
  // }
  // function duplicateEmailSlotsInPlay() {
  // var entries = [];
  // DUPLICATE_EMAIL_SLOTS.forEach(function (slot) {
  // var input = duplicateEmailSlotInput(slot);
  // if (input) entries.push({ slot: slot, input: input });
  // });
  // return entries;
  // }
  // function duplicateEmailValue(input) {
  // return ((input && input.value) || "").trim().toLowerCase();
  // }
  // // Worth a lookup: a complete address the endpoint will accept. Both shapes
  // // are applied because the endpoint rejects anything its own EMAIL_SHAPE
  // // fails, and a 400 is a wasted round trip.
  // function duplicateEmailCheckable(value) {
  // return value !== "" && value.length <= 254 && EMAIL_PATTERN.test(value) && EMAIL_SHAPE.test(value);
  // }
  // // true (registered), false (clear), or null for "not looked up yet".
  // function duplicateEmailVerdict(value) {
  // return Object.prototype.hasOwnProperty.call(duplicateEmailResults, value) ? duplicateEmailResults[value] : null;
  // }
  // function lookupDuplicateEmail(value) {
  // if (Object.prototype.hasOwnProperty.call(duplicateEmailResults, value)) {
  // return Promise.resolve(duplicateEmailResults[value]);
  // }
  // if (duplicateEmailPending[value]) return duplicateEmailPending[value];
  // var request = fetch(PREFETCH_ENDPOINT + "/exists?email=" + encodeURIComponent(value)).then(function (res) {
  // if (!res.ok) throw new Error("HTTP " + res.status);
  // return res.json();
  // }).then(function (data) {
  // duplicateEmailResults[value] = !!(data && data.exists);
  // return duplicateEmailResults[value];
  // }).catch(function (err) {
  // // Fail open: a signup must never be blocked by our own outage.
  // console.warn("Contour Form 1 logic: duplicate email check failed:", err);
  // duplicateEmailResults[value] = false;
  // return false;
  // }).then(function (exists) {
  // delete duplicateEmailPending[value];
  // return exists;
  // });
  // duplicateEmailPending[value] = request;
  // return request;
  // }
  // // An unknown verdict passes here; duplicateEmailPendingGate() resolves it.
  // function duplicateEmailSlotIsValid(slot) {
  // var input = duplicateEmailSlotInput(slot);
  // if (!input) return true;
  // var value = duplicateEmailValue(input);
  // if (!duplicateEmailCheckable(value)) return true;
  // return duplicateEmailVerdict(value) !== true;
  // }
  // function updateDuplicateEmailError(slot) {
  // var input = q(slot.selector);
  // if (!input) return;
  // ensureContourError(input, DUPLICATE_EMAIL_ERROR_CLASS, slot.message);
  // if (duplicateEmailSlotIsValid(slot)) {
  // clearContourError(input, DUPLICATE_EMAIL_ERROR_CLASS);
  // return;
  // }
  // showContourError(input, DUPLICATE_EMAIL_ERROR_CLASS);
  // }
  // // Switching flow moves which box counts as whose, so a message raised
  // // against an address that is no longer being checked must not be left
  // // behind under the new label — and one that is still standing has to stay.
  // function refreshDuplicateEmailErrors() {
  // DUPLICATE_EMAIL_SLOTS.forEach(updateDuplicateEmailError);
  // }
  // function checkDuplicateEmailOnBlur(slot) {
  // var input = duplicateEmailSlotInput(slot);
  // if (!input) return;
  // var value = duplicateEmailValue(input);
  // if (!duplicateEmailCheckable(value)) {
  // clearContourError(input, DUPLICATE_EMAIL_ERROR_CLASS);
  // return;
  // }
  // lookupDuplicateEmail(value).then(function () {
  // // Typed on since the lookup left: whatever is in the box now owns the
  // // verdict, and its own blur will ask for it.
  // if (duplicateEmailValue(input) !== value) return;
  // updateDuplicateEmailError(slot);
  // syncFieldErrorAria();
  // });
  // }
  // // A submit can arrive before an address has ever been looked up — autofill
  // // then Enter never blurs the field. The registered validators are
  // // synchronous, so unknown verdicts are resolved here instead: block this
  // // round quietly, and once the answers land either raise the messages or
  // // send the form on its way. Bound after runSubmitGate, so a round already
  // // blocked by another field never reaches this and never spends a lookup;
  // // the cached verdicts then take the re-submission straight through.
  // function duplicateEmailPendingGate(e) {
  // if (!duplicateEmailCheckEnabled()) return;
  // var waiting = [];
  // duplicateEmailSlotsInPlay().forEach(function (entry) {
  // var value = duplicateEmailValue(entry.input);
  // if (!duplicateEmailCheckable(value)) return;
  // if (duplicateEmailVerdict(value) !== null) return;
  // waiting.push(value);
  // });
  // if (waiting.length === 0) return;
  // e.preventDefault();
  // e.stopImmediatePropagation();
  // Promise.all(waiting.map(lookupDuplicateEmail)).then(function () {
  // var flagged = [];
  // DUPLICATE_EMAIL_SLOTS.forEach(function (slot) {
  // updateDuplicateEmailError(slot);
  // if (duplicateEmailSlotIsValid(slot)) return;
  // var input = duplicateEmailSlotInput(slot);
  // if (input) flagged.push({ wrap: fieldWrapper(input) || input, input: input });
  // });
  // if (flagged.length === 0) {
  // // Clean, and now cached: the same click, finished.
  // if (typeof formRoot.requestSubmit === "function") {
  // formRoot.requestSubmit();
  // } else {
  // var button = submitButtonEl();
  // if (button) button.click();
  // }
  // return;
  // }
  // markSubmitBusy(false);
  // // The verdicts can land a second or more after the click, by which time
  // // the caret may have moved on. Always scroll to the reason the submit
  // // did nothing, but only take focus if nothing else holds it.
  // var active = document.activeElement;
  // var caretIsFree = !active || active === document.body || active.type === "submit" || active.tagName === "BUTTON";
  // reportFieldError(flagged[0].wrap, caretIsFree ? flagged[0].input : null);
  // showFormErrorSummary(flagged.map(function (item) {
  // return item.wrap;
  // }));
  // syncFieldErrorAria();
  // });
  // }
  // function enforceDuplicateEmailValidation() {
  // if (!duplicateEmailCheckEnabled()) return;
  // if (!duplicateEmailContactTypeBound) {
  // duplicateEmailContactTypeBound = true;
  // onContactTypeChange(refreshDuplicateEmailErrors);
  // }
  // DUPLICATE_EMAIL_SLOTS.forEach(function (slot) {
  // // Bound whether or not the slot is in play right now: which of them is
  // // is decided when an event fires, not here. student_email is not even in
  // // the DOM until the Guardian flow is chosen, and HubSpot rebuilds either
  // // box when its own validation fires, so this runs from the form observer
  // // and skips an input that already carries the check.
  // var input = q(slot.selector);
  // if (!input) return;
  // if (input.getAttribute(DUPLICATE_EMAIL_BOUND_ATTR) !== "1") {
  // input.setAttribute(DUPLICATE_EMAIL_BOUND_ATTR, "1");
  // input.addEventListener("blur", function () {
  // checkDuplicateEmailOnBlur(slot);
  // });
  // input.addEventListener("input", function () {
  // // Typing only ever takes the message away; it comes back on the way out.
  // clearContourError(input, DUPLICATE_EMAIL_ERROR_CLASS);
  // });
  // }
  // if (formRoot && !duplicateEmailGatesBound[slot.key]) {
  // duplicateEmailGatesBound[slot.key] = true;
  // // One validator per box, so a summary that names both can name both.
  // registerSubmitValidator({
  // isValid: function () {
  // return duplicateEmailSlotIsValid(slot);
  // },
  // showError: function () {
  // var current = duplicateEmailSlotInput(slot);
  // if (!current) return;
  // updateDuplicateEmailError(slot);
  // reportFieldError(fieldWrapper(current) || current, current);
  // },
  // anchor: function () {
  // var current = duplicateEmailSlotInput(slot);
  // return current ? fieldWrapper(current) || current : null;
  // }
  // });
  // }
  // });
  // if (formRoot && !duplicateEmailPendingGateBound) {
  // duplicateEmailPendingGateBound = true;
  // formRoot.addEventListener("submit", duplicateEmailPendingGate, true);
  // }
  // }
  /* =========================================================
     STUDENT PHONE NUMBER — country code + number segmentation
     -----------------------------------------------------------
     student_phone_number is a HubSpot "phone number" property, but the form
     field carries no useCountryCodeSelect metaData (unlike the guardian
     "phone" field, which also has a 7:20 digit-range validation configured),
     so HubSpot renders it as one plain tel input with no country selector.

     Rather than depend on that per-field toggle being flipped in the HubSpot
     form editor, build the same two-part control here: a country <select>
     plus the original input, which keeps carrying the submitted value in
     "+<dial> <national>" form — the same shape HubSpot's own widget submits.
     If the native toggle IS enabled later, HubSpot renders
     .hs-fieldtype-intl-phone itself and enhanceStudentPhoneField() bails out,
     leaving the native widget untouched.
  ========================================================= */
  // Injected rather than left to form1.css alone: that stylesheet lives in the
  // Webflow page header, so a CSS-only change needs a Webflow edit + publish,
  // while these ship with the form1.js push. Mirrors the "injected country-code
  // selector" and "student/guardian field pairing" blocks in form1.css — keep
  // the two in step. Appended after the header CSS, so it wins on order.
  function injectStudentPhoneStyles() {
    if (document.getElementById("contour-student-phone-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-student-phone-styles";
    // The half-width rule is listed twice, the second time at the same
    // specificity as the header CSS's ".hs-dependent-field > .hs-form-field"
    // full-width default, so it can't lose to it on specificity — only the
    // first selector applies if HubSpot ever nests the field deeper.
    style.textContent = ".hs-form .hs_student_phone_number, .hs-form .hs-dependent-field > .hs_student_phone_number { flex: 0 0 calc(50% - 0.375rem) !important; box-sizing: border-box; margin-bottom: 0 !important; min-width: 0 !important; }" + ".hs-form .contour-intl-phone { display: flex; align-items: stretch; gap: 0.5rem; width: 100%; box-sizing: border-box; }" + '.hs-form select.contour-intl-phone__country:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { flex: 0 0 auto !important; width: auto !important; min-width: 90px; max-width: 130px; }' + '.hs-form input.contour-intl-phone__number:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { flex: 1 1 auto !important; width: auto !important; min-width: 0; }' + "@media screen and (max-width: 767px) { .hs-form .hs_student_phone_number, .hs-form .hs-dependent-field > .hs_student_phone_number { flex: 0 0 100% !important; } }" + '@media screen and (max-width: 480px) { .hs-form select.contour-intl-phone__country:not([type="checkbox"]):not([type="radio"]):not([type="file"]) { min-width: 76px; } }';
    document.head.appendChild(style);
  }
  var STUDENT_PHONE_DEFAULT_ISO = "au";
  // HubSpot's native intl-phone widget (the guardian/Your Phone field) geo-
  // detects the visitor's country and seeds its box with the dial code
  // ("+91" in India) before this code ever runs. The student widget mirrors
  // that answer instead of always opening on Australia, so the two phone
  // fields greet the visitor the same way (Amrit, 21 Aug 2026). The dial
  // code is read off the seeded value rather than HubSpot's select, whose
  // option format is theirs to change.
  function detectedPhoneIso() {
    var nativeInput = formRoot ? formRoot.querySelector('.hs-fieldtype-intl-phone input[type="tel"]') : null;
    var value = nativeInput ? (nativeInput.value || "").trim() : "";
    var parts = value.charAt(0) === "+" ? splitE164(value) : null;
    return parts ? parts.iso : STUDENT_PHONE_DEFAULT_ISO;
  }
  // The native widget labels countries as "India (भारत)" — English name plus
  // the native-script one — while the student widget shows just "India". The
  // parenthetical goes only when it holds non-ASCII text: "Congo (DRC)" is a
  // disambiguation, not a translation, and must stay. Idempotent — once
  // stripped there is no parenthetical left to match, so the MutationObserver
  // that re-runs this can never feed itself.
  function normalizeNativePhoneCountryNames() {
    if (!formRoot) return;
    qAll(".hs-fieldtype-intl-phone select option").forEach(function (option) {
      var match = option.textContent.match(/^(.*\S)\s*\(([^)]*)\)\s*$/);
      if (!match || !/[^ -]/.test(match[2])) return;
      option.textContent = match[1];
    });
  }
  var studentPhoneCountries = null;
  function getStudentPhoneCountries() {
    if (studentPhoneCountries) return studentPhoneCountries;
    // Intl.DisplayNames turns the ISO codes already in PHONE_DIAL_CODES into
    // country names ("au" -> "Australia") without shipping a name table;
    // falls back to the uppercased code where it isn't supported.
    var display = null;
    try {
      if (typeof Intl !== "undefined" && Intl.DisplayNames) {
        display = new Intl.DisplayNames(["en"], {
          type: "region"
        });
      }
    } catch (e) {
      display = null;
    }
    studentPhoneCountries = PHONE_DIAL_CODES.map(function (entry) {
      var upper = entry[1].toUpperCase();
      var name = upper;
      if (display) {
        try {
          name = display.of(upper) || upper;
        } catch (e2) {
          name = upper;
        }
      }
      return {
        iso: entry[1],
        dial: entry[0],
        name: name
      };
    }).sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    return studentPhoneCountries;
  }
  function studentPhoneDial(select) {
    var opt = select.options[select.selectedIndex];
    return opt ? opt.getAttribute("data-dial") || "" : "";
  }
  function selectStudentPhoneCountry(select, iso) {
    var target = String(iso || "").toLowerCase();
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].value === target) {
        select.selectedIndex = i;
        return;
      }
    }
  }
  function formatStudentPhone(dial, nationalDigits) {
    // Leading zeros are trunk prefixes (0470… in AU, 07… in the UK) and are
    // never part of the international number.
    var national = String(nationalDigits || "").replace(/\D/g, "").replace(/^0+/, "");
    if (!dial) return national === "" ? "" : "+" + national;
    // The dial code stays in the box even with no number typed yet, so the
    // field reads the same as HubSpot's own phone widget from first render
    // (which seeds "+61" the moment the form loads).
    return national === "" ? "+" + dial + " " : "+" + dial + " " + national;
  }
  function normalizeStudentPhoneInput(select, input) {
    var value = (input.value || "").trim();
    if (value === "") return;
    // A pasted/prefilled international number wins over the current select —
    // sync the dropdown to it instead of prefixing a second dial code.
    var parts = value.charAt(0) === "+" ? splitE164(value) : null;
    if (parts) {
      selectStudentPhoneCountry(select, parts.iso);
      input.value = formatStudentPhone(parts.dial, parts.national);
      return;
    }
    input.value = formatStudentPhone(studentPhoneDial(select), value);
  }
  /* The built control is not the student's alone any more. The guardian boxes
     behind the "Add" prompt need the same country selector, and guardian_phone
     carries no useCountryCodeSelect either, so everything below is keyed on a
     config rather than on one selector — one entry per field that gets the
     built widget. A field whose HubSpot toggle IS switched on renders
     .hs-fieldtype-intl-phone and the builder bails, leaving the native widget
     alone; the state and error functions still read it correctly, because
     phoneGroupDial() knows both containers. */
  var INJECTED_PHONE_FIELDS = [{
    key: "student",
    selector: FIELD_SELECTORS.studentPhone,
    countryLabel: "Student phone country",
    errorClass: "contour-student-phone-error",
    boundAttr: "data-contour-student-phone-bound"
  }, {
    key: "addGuardian",
    selector: FIELD_SELECTORS.addGuardianPhone,
    // Optional in HubSpot, so a box holding nothing but its dial code is an
    // unanswered question rather than a half-finished one.
    optional: true,
    countryLabel: "Guardian phone country",
    errorClass: "contour-add-guardian-phone-error",
    boundAttr: "data-contour-add-guardian-phone-bound"
  }];
  function enhanceInjectedPhoneField(cfg) {
    var input = q(cfg.selector);
    if (!input || input.type === "hidden") return;
    if (input.closest(".contour-intl-phone")) return;
    if (input.closest(".hs-fieldtype-intl-phone")) return;
    var parent = input.parentElement;
    if (!parent) return;
    var group = document.createElement("div");
    group.className = "contour-intl-phone";
    var select = document.createElement("select");
    select.className = "hs-input contour-intl-phone__country";
    select.setAttribute("aria-label", cfg.countryLabel);
    getStudentPhoneCountries().forEach(function (country) {
      var opt = document.createElement("option");
      opt.value = country.iso;
      opt.setAttribute("data-dial", country.dial);
      opt.textContent = country.name;
      select.appendChild(opt);
    });
    parent.insertBefore(group, input);
    group.appendChild(select);
    group.appendChild(input);
    input.classList.add("contour-intl-phone__number");
    input.type = "tel";
    input.setAttribute("autocomplete", "tel");
    var existing = (input.value || "").trim();
    var existingParts = existing.charAt(0) === "+" ? splitE164(existing) : null;
    selectStudentPhoneCountry(select, existingParts ? existingParts.iso : detectedPhoneIso());
    // Seed the dial code straight away (no input/change events — this isn't the
    // user typing), matching how HubSpot's own widget shows "+61" on load.
    input.value = existing === "" ? formatStudentPhone(studentPhoneDial(select), "") : input.value;
    if (existing !== "") normalizeStudentPhoneInput(select, input);
    var previousDial = studentPhoneDial(select);
    select.addEventListener("change", function () {
      var digits = (input.value || "").replace(/\D/g, "");
      if (previousDial && digits.indexOf(previousDial) === 0) {
        digits = digits.slice(previousDial.length);
      }
      previousDial = studentPhoneDial(select);
      input.value = formatStudentPhone(previousDial, digits);
      fireInputEvents(input);
      updateInjectedPhoneError(cfg);
    });
    input.addEventListener("input", function () {
      updateInjectedPhoneError(cfg);
    });
    input.addEventListener("blur", function () {
      // Clearing the box entirely still leaves the dial code behind, so the
      // control never loses the country half of the pair.
      if ((input.value || "").trim() === "") {
        input.value = formatStudentPhone(studentPhoneDial(select), "");
      } else {
        normalizeStudentPhoneInput(select, input);
      }
      previousDial = studentPhoneDial(select);
      fireInputEvents(input);
      updateInjectedPhoneError(cfg, true);
    });
  }
  function enhanceStudentPhoneField() {
    INJECTED_PHONE_FIELDS.forEach(enhanceInjectedPhoneField);
  }
  function watchStudentPhoneField() {
    // The fields sit inside the Contact Type dependent group, so they aren't
    // in the DOM at init, and HubSpot re-renders them whenever native
    // validation fires — the same behaviour watchSchoolFieldRerender() handles.
    // enhanceInjectedPhoneField() is idempotent, so the mutations it makes
    // itself just no-op on the next observer callback.
    var observer = new MutationObserver(function () {
      INJECTED_PHONE_FIELDS.forEach(function (cfg) {
        enhanceInjectedPhoneField(cfg);
        bindInjectedPhoneProxy(cfg);
      });
    });
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }
  // The blur and input listeners enhanceInjectedPhoneField() puts on the named
  // input never fire once enhancePhoneBoxes() has stood a proxy in front of it:
  // the named box is tabindex -1 and clipped, and the proxy is where the visitor
  // types. Without this the student's phone showed no error until submit while
  // the guardian's showed on the way out of the box (Amrit, 5 Sep 2026). The
  // proxy's own input listener writes the composed value onto the named box
  // synchronously, so injectedPhoneState() reads the settled value here.
  function bindInjectedPhoneProxy(cfg) {
    var input = q(cfg.selector);
    if (!input) return;
    var proxy = typableInput(input);
    if (!proxy || proxy === input) return;
    if (proxy.getAttribute(cfg.boundAttr) === "1") return;
    proxy.setAttribute(cfg.boundAttr, "1");
    proxy.addEventListener("input", function () {
      // Typing only ever takes the message away; it comes back on the way out.
      updateInjectedPhoneError(cfg);
    });
    proxy.addEventListener("blur", function () {
      updateInjectedPhoneError(cfg, true);
      syncFieldErrorAria();
    });
  }
  function bindStudentPhoneProxy() {
    INJECTED_PHONE_FIELDS.forEach(bindInjectedPhoneProxy);
  }
  // "ok" | "empty" | "incomplete" | "invalid". Seeding the dial code means the
  // input is never blank once rendered, so HubSpot's own required-field check
  // always passes — "incomplete" (dial code but no number) is therefore ours to
  // catch, with HubSpot's own wording so the field reads like the rest of them.
  function injectedPhoneState(cfg) {
    var input = q(cfg.selector);
    if (!input) return "ok";
    var wrap = fieldWrapper(input);
    if (wrap && !isFieldWrapVisible(wrap)) return "ok";
    var value = (input.value || "").trim();
    var digits = value.replace(/\D/g, "");
    // Genuinely blank: HubSpot's own required error covers it.
    if (value === "") return "empty";
    var group = input.closest(".contour-intl-phone");
    var select = group ? group.querySelector("select") : null;
    var dial = select ? studentPhoneDial(select) : phoneGroupDial(input);
    var national = dial && digits.indexOf(dial) === 0 ? digits.slice(dial.length) : digits;
    if (national === "") {
      // An optional box holding nothing but the dial code is an unanswered
      // box, not a half-answered one — the guardian block's fields are all
      // optional, so "incomplete" there would refuse a submission over a
      // question nobody was asked (Amrit, 22 Sep 2026).
      return cfg.optional ? "empty" : "incomplete";
    }
    // Judged on the national digits alone, the same way the guardian phone is
    // (contactFormatIsValid). Counting the dial code in let "+61 41234" through
    // as seven digits when the visitor had typed five (Amrit, 5 Sep 2026).
    if (!phoneNationalLengthOk(dial, national)) return "invalid";
    return "ok";
  }
  function injectedPhoneIsValid(cfg) {
    var state = injectedPhoneState(cfg);
    return state === "ok" || state === "empty";
  }
  function studentPhoneState() {
    return injectedPhoneState(INJECTED_PHONE_FIELDS[0]);
  }
  function studentPhoneIsValid() {
    return injectedPhoneIsValid(INJECTED_PHONE_FIELDS[0]);
  }
  function ensureInjectedPhoneError(cfg) {
    var input = q(cfg.selector);
    if (!input) return null;
    var wrap = fieldWrapper(input) || input.parentElement;
    if (!wrap) return null;
    var existing = wrap.querySelector("." + cfg.errorClass);
    if (existing) return existing;
    var errorList = document.createElement("ul");
    errorList.className = "no-list hs-error-msgs inputs-list " + cfg.errorClass;
    errorList.setAttribute("role", "alert");
    hideErrorList(errorList);
    var errorItem = document.createElement("li");
    var errorLabel = document.createElement("label");
    errorLabel.className = "hs-error-msg hs-main-font-element";
    errorItem.appendChild(errorLabel);
    errorList.appendChild(errorItem);
    wrap.appendChild(errorList);
    return errorList;
  }
  function updateInjectedPhoneError(cfg, showWhenInvalid) {
    var input = q(cfg.selector);
    var errorList = ensureInjectedPhoneError(cfg);
    if (!input || !errorList) return;
    var state = injectedPhoneState(cfg);
    // The red state has to land on the box the visitor can see. Once
    // enhancePhoneBoxes() has run, that is the proxy beside the named input,
    // and the named input itself is clipped off the page.
    var visible = typableInput(input);
    // A field left on HubSpot's own widget speaks for itself; two red lines
    // under one box saying much the same thing is worse than either alone.
    if (state === "ok" || state === "empty" || nativeErrorShowing(input)) {
      input.classList.remove("invalid", "error");
      if (visible !== input) visible.classList.remove("invalid", "error");
      hideErrorList(errorList);
      return;
    }
    if (!showWhenInvalid) return;
    var errorLabel = errorList.querySelector(".hs-error-msg");
    var message = state === "incomplete" ? "Please complete this required field." : phoneLengthMessage(phoneGroupDial(input));
    // Same guard as refreshContactFormatError: no write unless the text moves.
    if (errorLabel && errorLabel.textContent !== message) errorLabel.textContent = message;
    input.classList.add("invalid", "error");
    if (visible !== input) visible.classList.add("invalid", "error");
    showErrorList(errorList);
  }
  function updateStudentPhoneError(showWhenInvalid) {
    updateInjectedPhoneError(INJECTED_PHONE_FIELDS[0], showWhenInvalid);
  }
  function enforceStudentPhoneValidation() {
    if (!formRoot) return;
    INJECTED_PHONE_FIELDS.forEach(function (cfg) {
      registerSubmitValidator({
        isValid: function () {
          return injectedPhoneIsValid(cfg);
        },
        showError: function () {
          updateInjectedPhoneError(cfg, true);
          var input = q(cfg.selector);
          // Focus goes to the box the visitor can type in, not the clipped one.
          reportFieldError(fieldWrapper(input) || input, typableInput(input));
        },
        anchor: function () {
          var input = q(cfg.selector);
          return input ? fieldWrapper(input) || input : null;
        }
      });
    });
  }
  /* =========================================================
     INTERNAL-ONLY QUESTIONS
     -----------------------------------------------------------
     Questions only staff answer, when they take a signup on someone's
     behalf. Public visitors must never see them; ?type=internal on the
     form URL reveals them and makes them required.

     Each field is deliberately NOT hidden in HubSpot: a hidden field is
     rendered as <input type="hidden"> with the <select> and every option
     dropped from the page (the embed bundle picks the component from the
     hidden flag before it consults the field type), leaving nothing to
     reveal. They are also deliberately NOT required in HubSpot, because a
     native required mark both blocks public visitors on a field they
     can't see and makes enforceFieldRequiredValidation() bail out.
     ========================================================= */
  var INTERNAL_TYPE_PARAM = "type";
  var INTERNAL_TYPE_VALUE = "internal";
  // publicValue is what a normal visitor's submission records while the
  // question is hidden — "" leaves the property blank. A non-empty one is also
  // taken off the menu in internal mode, so staff can't pick the public default.
  var INTERNAL_ONLY_FIELDS = [{
    key: "contactMethod",
    slug: "contact-method",
    publicValue: "Website Sign-Ups",
    errorText: "Please select how they contacted us."
  }, {
    key: "signedUpBy",
    slug: "signed-up-by",
    publicValue: "",
    errorText: "Please select who signed them up.",
    searchable: true,
    searchPlaceholder: "Start typing a name"
  }];
  INTERNAL_ONLY_FIELDS.forEach(function (config) {
    config.errorClass = "contour-" + config.slug + "-error";
    config.updateRequiredMark = createRequiredMarkUpdater(config.key, "contour-" + config.slug + "-required");
    config.cleared = false;
  });
  function isInternalMode() {
    return getUrlParam(INTERNAL_TYPE_PARAM).trim().toLowerCase() === INTERNAL_TYPE_VALUE;
  }
  function selectOptions(select) {
    return Array.prototype.slice.call(select.options);
  }
  // Returns true when it had to create one, which also means HubSpot has just
  // rendered the <select> fresh — without a blank option the browser preselects
  // the first real one, so the caller has to clear that.
  function ensureBlankOption(select) {
    var existing = selectOptions(select).some(function (option) {
      return option.value === "";
    });
    if (existing) return false;
    var placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Please select";
    select.insertBefore(placeholder, select.firstChild);
    return true;
  }
  // setSelectOrTextValue() ignores "" by design, so clearing needs its own path.
  function clearSelectValue(select) {
    if (select.value === "") return;
    select.value = "";
    select.dispatchEvent(new Event("input", {
      bubbles: true
    }));
    select.dispatchEvent(new Event("change", {
      bubbles: true
    }));
  }
  /* ---------------------------------------------------------
     Searchable dropdown
     -----------------------------------------------------------
     Turns a <select> into a type-to-filter combobox for lists too long to
     scan by eye — the same interaction as the school field. The <select>
     itself stays in the DOM as the value HubSpot submits, just visually
     hidden, so the option list needs no duplicating here and grows
     automatically as staff are added in HubSpot.

     The class names are the school combobox's on purpose. The live CSS
     lives in the Webflow page header (css/form1.css is only a reference
     copy), so a fresh set of names would need a Webflow paste and publish
     before it looked right.
     --------------------------------------------------------- */
  var COMBOBOX_CLASS = "contour-school-search";
  var comboboxTargets = new WeakMap();
  function comboboxWrapperOf(select) {
    var previous = select.previousElementSibling;
    if (!previous || !previous.classList.contains(COMBOBOX_CLASS)) return null;
    // When HubSpot re-renders it swaps in a new <select> in the same position, so
    // position alone doesn't prove the combobox belongs to it. A wrapper built
    // for the old element still writes to that now-detached <select>, which would
    // look like it worked while submitting nothing — treat it as absent so the
    // caller rebuilds.
    return comboboxTargets.get(previous) === select ? previous : null;
  }
  function selectableOptions(select) {
    return selectOptions(select).filter(function (option) {
      return option.value !== "" && !option.hidden && !option.disabled;
    });
  }
  function optionLabelFor(select, value) {
    if (!value) return "";
    var chosen = selectOptions(select).filter(function (option) {
      return option.value === value;
    })[0];
    return chosen ? chosen.textContent.trim() : "";
  }
  // Keeps the visible text honest when something else changes the select —
  // evaluateInternalOnlyField() clearing it, or a HubSpot re-render. Skipped
  // while the field has focus so it can't overwrite what is being typed.
  function syncComboboxInput(select) {
    var wrapper = comboboxWrapperOf(select);
    if (!wrapper) return;
    var input = wrapper.querySelector("input");
    if (!input || document.activeElement === input) return;
    input.value = optionLabelFor(select, select.value);
  }
  function enhanceSearchableSelect(select, config) {
    if (comboboxWrapperOf(select)) return;
    var fieldWrap = fieldWrapper(select);
    // A HubSpot re-render can swap the <select> out from under an existing
    // combobox, orphaning it next to an element no longer on the page. Clear any
    // before building a fresh one, so the field never ends up with two.
    if (fieldWrap) {
      Array.prototype.forEach.call(fieldWrap.querySelectorAll("." + COMBOBOX_CLASS), function (stale) {
        if (stale.parentNode) stale.parentNode.removeChild(stale);
      });
    }
    var wrapper = document.createElement("div");
    wrapper.className = COMBOBOX_CLASS;
    comboboxTargets.set(wrapper, select);
    // No name attribute: this input is a filter, never a submitted value.
    var input = document.createElement("input");
    input.type = "text";
    input.className = "hs-input";
    input.id = "contour-" + config.slug + "-search";
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-expanded", "false");
    input.setAttribute("autocomplete", "off");
    if (config.searchPlaceholder) input.placeholder = config.searchPlaceholder;
    var listbox = document.createElement("ul");
    listbox.className = COMBOBOX_CLASS + "__listbox";
    listbox.id = "contour-" + config.slug + "-listbox";
    listbox.setAttribute("role", "listbox");
    listbox.hidden = true;
    input.setAttribute("aria-controls", listbox.id);
    wrapper.appendChild(input);
    wrapper.appendChild(listbox);
    select.parentNode.insertBefore(wrapper, select);
    var label = fieldWrap ? fieldWrap.querySelector("label") : null;
    if (label) label.setAttribute("for", input.id);
    var matches = [];
    var activeIndex = -1;
    function close() {
      listbox.hidden = true;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
      activeIndex = -1;
    }
    function setActive(index) {
      var rendered = listbox.querySelectorAll("[role=option]");
      if (rendered.length === 0) return;
      if (index < 0) index = rendered.length - 1;
      if (index >= rendered.length) index = 0;
      activeIndex = index;
      Array.prototype.forEach.call(rendered, function (li, i) {
        li.setAttribute("aria-selected", i === index ? "true" : "false");
      });
      input.setAttribute("aria-activedescendant", rendered[index].id);
      if (rendered[index].scrollIntoView) rendered[index].scrollIntoView({
        block: "nearest"
      });
    }
    function commit(option) {
      select.value = option.value;
      select.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      select.dispatchEvent(new Event("change", {
        bubbles: true
      }));
      input.value = option.textContent.trim();
      close();
    }
    function render(query) {
      var normalized = query.trim().toLowerCase();
      matches = selectableOptions(select).filter(function (option) {
        return !normalized || option.textContent.toLowerCase().indexOf(normalized) !== -1;
      });
      listbox.innerHTML = "";
      activeIndex = -1;
      input.removeAttribute("aria-activedescendant");
      if (matches.length === 0) {
        var empty = document.createElement("li");
        empty.className = COMBOBOX_CLASS + "__option";
        empty.setAttribute("aria-disabled", "true");
        empty.textContent = "No matches";
        listbox.appendChild(empty);
      } else {
        matches.forEach(function (option, i) {
          var li = document.createElement("li");
          li.className = COMBOBOX_CLASS + "__option";
          li.id = listbox.id + "-option-" + i;
          li.setAttribute("role", "option");
          li.setAttribute("aria-selected", "false");
          li.textContent = option.textContent.trim();
          li.addEventListener("mousedown", function (e) {
            // Ahead of blur, so the click isn't lost to the field closing first.
            e.preventDefault();
            commit(option);
          });
          listbox.appendChild(li);
        });
      }
      listbox.hidden = false;
      input.setAttribute("aria-expanded", "true");
    }
    input.addEventListener("input", function () {
      render(input.value);
    });
    input.addEventListener("focus", function () {
      input.select();
      render("");
    });
    input.addEventListener("blur", function () {
      // Typing a name without picking it selects nothing, so drop the query
      // rather than leave text that reads like an answer.
      close();
      input.value = optionLabelFor(select, select.value);
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (listbox.hidden) {
          render(input.value);
          setActive(0);
          return;
        }
        setActive(activeIndex + (e.key === "ArrowDown" ? 1 : -1));
        return;
      }
      if (e.key === "Enter") {
        if (!listbox.hidden && activeIndex >= 0 && matches[activeIndex]) {
          e.preventDefault();
          commit(matches[activeIndex]);
        }
        return;
      }
      if (e.key === "Escape") {
        close();
        input.value = optionLabelFor(select, select.value);
      }
    });
    input.value = optionLabelFor(select, select.value);
  }
  function evaluateInternalOnlyField(config) {
    var select = q(FIELD_SELECTORS[config.key]);
    if (!select) return;
    var internal = isInternalMode();
    toggleFieldWrapper(select, internal);
    config.updateRequiredMark(internal);
    if (!internal) {
      // Force the public value even though the question is hidden: HubSpot
      // preselects the first real option when it renders no blank one, which
      // would otherwise submit a staff-only answer for a public visitor.
      if (!config.publicValue) clearSelectValue(select); else if (select.value !== config.publicValue) {
        setSelectOrTextValue(FIELD_SELECTORS[config.key], config.publicValue);
      }
      return;
    }
    // Take the public default off the menu so staff make a real choice.
    // Hidden + disabled rather than removed: the <select> is React-owned, and
    // detaching a child it still tracks can throw on its next re-render.
    var freshRender = ensureBlankOption(select);
    if (config.publicValue) {
      selectOptions(select).forEach(function (option) {
        if (option.value !== config.publicValue) return;
        option.hidden = true;
        option.disabled = true;
      });
    }
    // Nothing may arrive preselected. Clear on the first pass, on a fresh
    // HubSpot render, and any time the public default is showing — but leave a
    // staff member's own choice alone on subsequent observer callbacks.
    if (freshRender || !config.cleared || config.publicValue && select.value === config.publicValue) {
      clearSelectValue(select);
      config.cleared = true;
    }
    if (config.searchable) {
      // Only built in internal mode — a hidden question needs no combobox, and
      // building one would fight the wrapper being display:none.
      enhanceSearchableSelect(select, config);
      // Re-asserted on every pass rather than once at build time: a re-render
      // that keeps the same <select> node can still drop the inline style, which
      // would leave the native dropdown showing beside the combobox.
      select.style.display = "none";
      syncComboboxInput(select);
    }
  }
  function evaluateInternalOnlyFields() {
    INTERNAL_ONLY_FIELDS.forEach(evaluateInternalOnlyField);
    // Last, and on every pass: the pass above clears the value on a fresh
    // render and re-hides the native select, so the identity has to be laid
    // back down afterwards or a HubSpot re-render silently unlocks the field
    // and strands the owner id on a name nobody chose.
    applyStaffGateIdentity();
  }
  function watchInternalOnlyFields() {
    // HubSpot re-renders the form after hydration and again when its own
    // validation fires, which restores the default option and the wrapper's
    // display. evaluateInternalOnlyField() is idempotent, so the mutations it
    // makes itself no-op on the next observer callback.
    var observer = new MutationObserver(function () {
      evaluateInternalOnlyFields();
    });
    observer.observe(formRoot, {
      childList: true,
      subtree: true
    });
  }

  /* =========================================================
     STAFF GATE IDENTITY
     -----------------------------------------------------------
     js/staff-gate.js signs a staff member in before this form is created,
     and hands over a verified identity plus an option -> owner-id directory.
     Two jobs here: put that identity into signed_up_by so attribution stops
     being self-reported, and carry the owner id in a hidden field so
     Workflow B can set the record owner without guessing from a name.

     The select is never disabled. A disabled control submits nothing, which
     would blank signed_up_by entirely — the opposite of the point.
     ========================================================= */
  var STAFF_LOCK_CLASS = "contour-signed-up-by--locked";
  var STAFF_LOCK_INPUT_CLASS = "contour-signed-up-by--locked-input";
  var STAFF_HINT_CLASS = "contour-signed-up-by-hint";
  var STAFF_PAD_CLASS = "contour-signed-up-by-padded";
  /*
   * The option for staff who cannot find themselves. Its value is NA rather
   * than an owner id, and it is treated exactly as a public signup: no owner
   * is written, and Workflow B leaves the record's owner alone.
   */
  var STAFF_NO_OWNER_VALUE = "NA";

  // The option values ARE HubSpot owner ids now, so there is nothing to
  // resolve — except NA, which is not an owner at all.
  function ownerIdFromOption(value) {
    var picked = String(value === undefined || value === null ? "" : value).trim();
    return picked === STAFF_NO_OWNER_VALUE ? "" : picked;
  }
  var STAFF_UNMATCHED_TEXT = "We couldn't match your Contour account to this list — please pick your name.";

  function staffGateSession() {
    if (!window.ContourStaffGate || typeof window.ContourStaffGate.session !== "function") return null;
    return window.ContourStaffGate.session();
  }


  // Compared by value rather than by selector: option strings hold apostrophes
  // and nested brackets, and a selector built from one either throws or
  // quietly matches nothing.
  function selectHasOption(select, value) {
    var options = select.options;
    for (var i = 0; i < options.length; i++) {
      if (options[i].value === value) return true;
    }
    return false;
  }

  function writeOwnerId(value) {
    var hidden = q(FIELD_SELECTORS.signedUpByOwnerId);
    if (!hidden) return;
    hidden.value = value || "";
  }

  // Guarded inline rather than through a shared helper, because that is how
  // every other injector in this file does it.
  function injectStaffIdentityStyles() {
    if (document.getElementById("contour-staff-identity-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-staff-identity-styles";
    style.textContent = [
      /*
       * Only pointer-events. A background here landed on the combobox WRAPPER,
       * which has square corners, while the input inside it is rounded — so a
       * grey right-angle peeked out at each corner of the field.
       */
      "." + STAFF_LOCK_CLASS + "{pointer-events:none}",
      /*
       * The disabled look goes on the input itself, which is what a person
       * actually sees. !important because the Webflow page header styles
       * inputs with !important of its own.
       *
       * The input carries no name and is never submitted — the hidden <select>
       * is — so disabling it is safe. Disabling the SELECT would submit
       * nothing at all and blank signed_up_by.
       */
      "." + COMBOBOX_CLASS + " input." + STAFF_LOCK_INPUT_CLASS + "{",
      "background:#f1f3f6!important;color:#6b7280!important;-webkit-text-fill-color:#6b7280;",
      "cursor:not-allowed;opacity:1}",
      // Anchored to the combobox wrapper, so the icon rides inside the input's
      // right edge instead of adding a line of text under the field.
      "." + COMBOBOX_CLASS + ":has(." + STAFF_HINT_CLASS + "){position:relative}",
      "." + STAFF_HINT_CLASS + "{position:absolute;top:50%;right:22px;transform:translateY(-50%);",
      "width:20px;height:20px;padding:0;border:0;background:none;color:#8a94a6;cursor:help;",
      "display:flex;align-items:center;justify-content:center;z-index:3}",
      "." + STAFF_HINT_CLASS + " svg{width:20px;height:20px;display:block}",
      /*
       * !important because the Webflow page header sets input padding with
       * !important of its own, which beats an inline style however late it is
       * written — the trap that made an earlier inline padding-right silently
       * do nothing here. Without this the typed name runs under the icon.
       */
      "." + COMBOBOX_CLASS + " input." + STAFF_PAD_CLASS + "{padding-right:50px!important}",
      // Matched and locked: a badge, not a bare tick, so it reads as a state
      // the form is asserting rather than a mark someone left.
      "." + STAFF_HINT_CLASS + "[data-state='ok']{color:#0C3166;cursor:default;pointer-events:none}",
      // Red, because it discards something. The lift is small on purpose: it
      // has to read as "this responds" without drawing the eye away from the
      // field itself, which is where the person is actually working.
      "." + STAFF_HINT_CLASS + "[data-state='clear']{cursor:pointer;color:#d14343;",
      "transition:transform .15s ease,color .15s ease}",
      "." + STAFF_HINT_CLASS + "[data-state='clear']:hover,",
      "." + STAFF_HINT_CLASS + "[data-state='clear']:focus-visible{color:#b3261e;",
      // The base rule centres the icon with translateY(-50%), so the lift has
      // to carry that through or the icon jumps to the top of the field.
      "transform:translateY(calc(-50% - 2px))}",
      "." + STAFF_HINT_CLASS + ":hover,." + STAFF_HINT_CLASS + ":focus-visible{color:#0C3166}",
      "." + STAFF_HINT_CLASS + "__bubble{position:absolute;bottom:calc(100% + 10px);right:-6px;",
      "width:max-content;max-width:min(280px,70vw);padding:10px 12px;background:#0C3166;color:#fff;",
      "font-size:12.5px;line-height:1.45;font-weight:400;text-align:left;border-radius:8px;",
      "box-shadow:0 6px 20px rgba(12,49,102,.22);opacity:0;visibility:hidden;",
      "transition:opacity .15s ease,visibility .15s ease;pointer-events:none;z-index:4}",
      "." + STAFF_HINT_CLASS + "__bubble::after{content:'';position:absolute;top:100%;right:10px;",
      "border:6px solid transparent;border-top-color:#0C3166}",
      "." + STAFF_HINT_CLASS + ":hover ." + STAFF_HINT_CLASS + "__bubble,",
      "." + STAFF_HINT_CLASS + ":focus-visible ." + STAFF_HINT_CLASS + "__bubble{opacity:1;visibility:visible}"
    ].join("");
    document.head.appendChild(style);
  }

  /*
   * A hint inside the field rather than a line of error text beneath it.
   *
   * This is not a validation failure — the person is Contour staff, we simply
   * could not match them to a row in the map. A red sentence under the input
   * reads as "you did something wrong" for a state they cannot act on beyond
   * picking their own name, so it becomes a quiet icon on the input's right
   * edge that explains itself on hover or keyboard focus.
   */
  function staffHintIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    circle.setAttribute("cx", "12"); circle.setAttribute("cy", "12"); circle.setAttribute("r", "10");
    var stem = document.createElementNS("http://www.w3.org/2000/svg", "line");
    stem.setAttribute("x1", "12"); stem.setAttribute("y1", "11");
    stem.setAttribute("x2", "12"); stem.setAttribute("y2", "16");
    var dot = document.createElementNS("http://www.w3.org/2000/svg", "line");
    dot.setAttribute("x1", "12"); dot.setAttribute("y1", "7.75");
    dot.setAttribute("x2", "12"); dot.setAttribute("y2", "7.75");
    svg.appendChild(circle);
    svg.appendChild(stem);
    svg.appendChild(dot);
    return svg;
  }

  function staffTickIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("cx", "12");
    ring.setAttribute("cy", "12");
    ring.setAttribute("r", "9.25");
    ring.setAttribute("stroke-width", "1.6");
    var tick = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    tick.setAttribute("points", "7.75 12.25 10.75 15.25 16.25 9.25");
    tick.setAttribute("stroke-width", "2");
    svg.appendChild(ring);
    svg.appendChild(tick);
    return svg;
  }

  function staffClearIcon() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    var a = document.createElementNS("http://www.w3.org/2000/svg", "line");
    a.setAttribute("x1", "6.5"); a.setAttribute("y1", "6.5");
    a.setAttribute("x2", "17.5"); a.setAttribute("y2", "17.5");
    var b = document.createElementNS("http://www.w3.org/2000/svg", "line");
    b.setAttribute("x1", "17.5"); b.setAttribute("y1", "6.5");
    b.setAttribute("x2", "6.5"); b.setAttribute("y2", "17.5");
    svg.appendChild(a);
    svg.appendChild(b);
    return svg;
  }

  /*
   * Clearing a searchable dropdown is otherwise impossible: the <select> holds
   * the value, the combobox input only mirrors its label, and backspacing the
   * input leaves the underlying selection intact. So the only way back to an
   * empty field was a page reload.
   */
  function buildStaffClear(select) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = STAFF_HINT_CLASS;
    button.setAttribute("aria-label", "Clear selection");
    button.appendChild(staffClearIcon());

    var bubble = document.createElement("span");
    bubble.className = STAFF_HINT_CLASS + "__bubble";
    bubble.setAttribute("role", "tooltip");
    bubble.textContent = "Clear selection";
    button.appendChild(bubble);
    button.addEventListener("click", function (event) {
      // Without this the click falls through and reopens the option list.
      event.preventDefault();
      event.stopPropagation();
      clearSelectValue(select);
      syncComboboxInput(select);
      applyStaffFieldIcon(select, false, STAFF_UNMATCHED_TEXT);
      var input = comboboxWrapperOf(select);
      input = input && input.querySelector("input");
      if (input) input.focus();
    });
    return button;
  }

  function buildStaffTick() {
    var tick = document.createElement("span");
    tick.className = STAFF_HINT_CLASS;
    tick.appendChild(staffTickIcon());
    return tick;
  }

  function buildStaffHint(text) {
    var hint = document.createElement("button");
    hint.type = "button";
    hint.className = STAFF_HINT_CLASS;
    hint.setAttribute("aria-label", text);
    hint.appendChild(staffHintIcon());

    var bubble = document.createElement("span");
    bubble.className = STAFF_HINT_CLASS + "__bubble";
    bubble.setAttribute("role", "tooltip");
    bubble.textContent = text;
    hint.appendChild(bubble);

    // A click would otherwise open the combobox list underneath it.
    hint.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
    });
    return hint;
  }

  /*
   * One icon on the field, in one of two states.
   *
   *   hint  an info mark, explaining on hover that we could not match this
   *         account — shown only while the field is still empty, because that
   *         is the only moment the explanation is actionable.
   *   ok    a navy tick in an outline circle, ONLY when we matched the account
   *         ourselves and locked the field. It is a badge for a state the form
   *         is asserting, so it carries no tooltip.
   *   clear a cross, when someone has picked their own name. It is the only
   *         way to empty a searchable dropdown — see buildStaffClear — and it
   *         deliberately does not claim the verification a tick would.
   *
   * The state is written to the element and compared before any swap — this
   * runs on every MutationObserver pass, and rebuilding the node each time
   * would be a mutation that wakes the observer that called it.
   */
  // Only reachable if a session stops matching mid-page — but a field left
  // disabled with nobody able to change it would be unusable, so undo it.
  function unlockStaffField(select) {
    var wrapper = comboboxWrapperOf(select);
    if (!wrapper) return;
    wrapper.classList.remove(STAFF_LOCK_CLASS);
    select.classList.remove(STAFF_LOCK_CLASS);
    select.removeAttribute("aria-readonly");
    var input = wrapper.querySelector("input");
    if (!input) return;
    input.classList.remove(STAFF_LOCK_INPUT_CLASS);
    input.disabled = false;
    input.readOnly = false;
    input.removeAttribute("aria-readonly");
    input.tabIndex = 0;
  }

  function applyStaffFieldIcon(select, matched, text) {
    var anchor = comboboxWrapperOf(select) || fieldWrapper(select);
    if (!anchor) return;
    var want = matched ? "ok" : select.value ? "clear" : "hint";
    var existing = anchor.querySelector("." + STAFF_HINT_CLASS);
    if (existing && existing.getAttribute("data-state") === want) return;
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    var field = anchor.querySelector("input");

    var icon = want === "ok" ? buildStaffTick()
      : want === "clear" ? buildStaffClear(select)
      : buildStaffHint(text);
    icon.setAttribute("data-state", want);
    // :has() is not universal, so the positioning context is set directly too.
    if (!anchor.style.position) anchor.style.position = "relative";
    // Keep the typed name clear of the icon.
    if (field) field.classList.add(STAFF_PAD_CLASS);
    anchor.appendChild(icon);
  }


  function lockStaffField(select) {
    select.setAttribute("aria-readonly", "true");
    select.classList.add(STAFF_LOCK_CLASS);
    /*
     * The combobox is the control a staff member actually sees: the native
     * <select> is put back to display:none by evaluateInternalOnlyField on
     * every observer pass. So lock the combobox's input rather than swapping
     * which element is visible — that swap is undone a tick later, leaving the
     * field with no visible control at all.
     */
    var wrapper = comboboxWrapperOf(select);
    if (!wrapper) return;
    wrapper.classList.add(STAFF_LOCK_CLASS);
    var input = wrapper.querySelector("input");
    if (!input) return;
    input.classList.add(STAFF_LOCK_INPUT_CLASS);
    // Genuinely disabled, not merely styled: no focus, no typing, no stray
    // keystroke reopening the list. Safe because this input has no name.
    input.disabled = true;
    input.readOnly = true;
    input.setAttribute("aria-readonly", "true");
    input.tabIndex = -1;
    syncComboboxInput(select);
  }

  // Per <select> NODE, not per field: a HubSpot re-render swaps in a new one,
  // and that new node needs its own listener while the old one is discarded
  // with it.
  var staffChangeBound = new WeakSet();

  function applyStaffGateIdentity() {
    if (!isInternalMode()) return;
    var select = q(FIELD_SELECTORS.signedUpBy);
    if (!select) return;

    var session = staffGateSession();
    if (!session) return;

    injectStaffIdentityStyles();

    // Resolve a manual pick through the same directory, so the hidden field
    // tracks whatever is actually selected. Bound once per node: this runs on
    // every observer pass, and an unguarded addEventListener would stack a
    // fresh copy each time.
    if (!staffChangeBound.has(select)) {
      staffChangeBound.add(select);
      select.addEventListener("change", function () {
        writeOwnerId(ownerIdFromOption(select.value));
        // Picking a name settles the field, clearing it opens the question
        // again — so the icon follows the selection, not just the match.
        applyStaffFieldIcon(select, false, STAFF_UNMATCHED_TEXT);
      });
    }

    /*
     * The gate hands over the signed-in person's HubSpot owner id, and the
     * dropdown's option values are owner ids, so the match is an exact string
     * comparison rather than anything parsed out of a label.
     *
     * An id with no matching option means they are not on the list yet — the
     * same outcome as HubSpot not knowing the address at all, so it falls
     * through to the manual pick rather than selecting nothing silently.
     */
    var ownerId = String(session.ownerId || "").trim();
    if (ownerId && selectHasOption(select, ownerId)) {
      if (select.value !== ownerId) {
        // Takes a SELECTOR, not an element — it resolves with q() internally.
        setSelectOrTextValue(FIELD_SELECTORS.signedUpBy, ownerId);
      }
      writeOwnerId(ownerId);
      lockStaffField(select);
      applyStaffFieldIcon(select, true, STAFF_UNMATCHED_TEXT);
      return;
    }

    /*
     * Derived from what is actually selected, never blanked outright. This
     * runs again on every pass, and by the second one a staff member may have
     * picked their own name — clearing here would strip the owner id back off
     * a name they had just chosen.
     */
    unlockStaffField(select);
    writeOwnerId(ownerIdFromOption(select.value));
    applyStaffFieldIcon(select, false, STAFF_UNMATCHED_TEXT);
  }
  function internalOnlyFieldSatisfied(config) {
    return function () {
      var select = q(FIELD_SELECTORS[config.key]);
      if (!select || select.value.trim() === "") return false;
      return !config.publicValue || select.value !== config.publicValue;
    };
  }
  function enforceInternalOnlyFieldValidation() {
    // Staff hit both of these blank on every internal signup. They used to
    // need a dedicated listener to surface together; the single submit gate
    // now shows every failing check at once, so registering them is enough.
    INTERNAL_ONLY_FIELDS.forEach(function (config) {
      enforceFieldRequiredValidation(config.key, config.errorText, config.errorClass, isInternalMode, internalOnlyFieldSatisfied(config));
    });
  }
  // Grey helper note under the intake year dropdown clarifying when the
  // 2027 program actually starts (Amitav's request).
  var INTAKE_YEAR_NOTE_TEXT = "Some of our 2027 programs begin as early as November 2026 with a two-week free trial.";
  function ensureIntakeYearNote() {
    var fieldEl = q(FIELD_SELECTORS.intakeYear);
    if (!fieldEl) return;
    // With the gate on, the dropdown is hidden and the question is asked by
    // the tiles at the top — the note goes under those instead, and says
    // what the tile captions leave out: which year a new student should
    // book for (Amrit, 7 Sep 2026).
    var gateBody = formRoot.querySelector("." + INTAKE_GATE_CLASS + "__body-inner");
    var host = gateBody || fieldWrapper(fieldEl);
    if (!host) return;
    if (host.querySelector(".contour-intake-year-note")) return;
    var note = document.createElement("div");
    note.className = "hs-field-desc contour-intake-year-note";
    note.textContent = gateBody ? intakeYearGateNoteText(fieldEl) : INTAKE_YEAR_NOTE_TEXT;
    host.appendChild(note);
  }
  function intakeYearGateNoteText(select) {
    var now = new Date().getFullYear();
    var next = intakeYearOptions(select).filter(function (option) {
      return parseInt(option.value, 10) === now + 1;
    })[0];
    if (!next) return INTAKE_YEAR_NOTE_TEXT;
    // Copy from the team (via Amrit, 8 Sep 2026): the pitch is the early
    // start and the nudge to book, not which year most people pick.
    return "Many of our " + next.label + " programs start as early as November. Sign up early to save your spot.";
  }
  /* =========================================================
     INTAKE YEAR GATE
     -----------------------------------------------------------
     "Which year are you interested in tutoring for?" used to sit inside
     Academic Details as a dropdown, after the visitor had already said who
     they were and given their details. The whole form is a different form
     for 2026 than for 2027 — year level, programs, subjects and campuses all
     read off it — so it is now the first thing asked, ahead of Student /
     Guardian, as two tiles in that selector's own language, and nothing else
     is shown until one is picked (Akshay via Amrit, 7 Sep 2026).

     The native <select> is not replaced: HubSpot validates and submits from
     its own field, and the matrix, the year-level relabel and the draft all
     read the field by name. Its wrapper is hidden and the tiles write into
     it through the same programmatic setter the prefill uses, so every
     evaluator downstream fires exactly as it did when the dropdown changed.
     The tiles are built from the select's own options, so a third year
     added in HubSpot appears here without a deploy.

     Two consequences fall out of writing programmatically:
       - the draft cache and the step logic both discount programmatic
         changes, so a pick reports itself as the visitor's own act directly
         (noteVisitorDraftEdit, the step flags);
       - the reverse direction is a sync, not an event: a draft restore or a
         pre-fill sets the select first, and the tiles read their state back
         from it on every intake evaluation.
     ========================================================= */
  var INTAKE_GATE_CLASS = "contour-intake-gate";
  var INTAKE_GATE_PENDING_CLASS = "contour-intake-gate-pending";
  // On the form for as long as the gate is rendered — the hook for layout
  // that only holds once the dropdown has left Academic Details.
  var INTAKE_GATE_ON_CLASS = "contour-intake-gate-on";
  // The gate is a section card: the same shell, header band and fold as
  // Academic Details and the rest, so its open and folded states belong to
  // one system rather than a bespoke row imitating a card (Amrit, 8 Sep 2026).
  var INTAKE_GATE_FOLDED_CLASS = "contour-section-box--collapsed";
  var INTAKE_GATE_TITLE = "Intake Year";
  var INTAKE_GATE_QUESTION_FALLBACK = "Which year are you interested in tutoring for?";
  // What a student_id link means when the record does not say: the coming
  // intake. Matched against the select's options before it is used, so a
  // form that has moved on to 2028 simply gets no default.
  var PREFILL_DEFAULT_INTAKE_YEAR = "2027";
  /* CLOSED INTAKE YEARS (Josh, 17 Nov 2026: "DISABLE ALL 2026 SIGNUPS ON THE
     SIGNUP FORM"). A closed year stays on the page as a greyed tile with a
     short note, so the visitor sees why, but it cannot be picked: the tile
     is a disabled button and the hidden dropdown's option is disabled. A
     closed year that arrives anyway (a pre-fill record, a restored draft, a
     browser restore, a preset_year link) is replaced by the coming intake,
     and Year Level, which meant "year level in <closed year>", is cleared
     for the visitor to answer again. The list is the closedIntakeYears
     setting. */
  function closedIntakeYears() {
    return String(settingValue("closedIntakeYears") || "").split(",").map(function (s) {
      return s.trim();
    }).filter(Boolean);
  }
  function intakeYearClosed(value) {
    var year = String(value == null ? "" : value).trim();
    return !!year && closedIntakeYears().indexOf(year) !== -1;
  }
  function openIntakeYearFallback() {
    var select = q(FIELD_SELECTORS.intakeYear);
    if (!select || intakeYearClosed(PREFILL_DEFAULT_INTAKE_YEAR)) return "";
    return intakeYearOptions(select).some(function (option) {
      return option.value === PREFILL_DEFAULT_INTAKE_YEAR;
    }) ? PREFILL_DEFAULT_INTAKE_YEAR : "";
  }
  // A record or draft about to be applied: its closed year and the year
  // level that went with it are not carried onto the page.
  function reopenClosedIntakeOnRecord(contact) {
    if (!contact || !intakeYearClosed(contact.which_year_are_you_interested_in_tutoring_for_)) return;
    contact.which_year_are_you_interested_in_tutoring_for_ = openIntakeYearFallback();
    contact.year_level = "";
  }
  var enforcingClosedIntake = false;
  function clearSelectValue(el) {
    if (!el || !el.value) return;
    el.value = "";
    asProgrammaticEdit(function () {
      el.dispatchEvent(new Event("input", {
        bubbles: true
      }));
      el.dispatchEvent(new Event("change", {
        bubbles: true
      }));
    });
  }
  function enforceClosedIntakeYears() {
    var select = q(FIELD_SELECTORS.intakeYear);
    if (!select || enforcingClosedIntake) return;
    Array.prototype.forEach.call(select.options, function (option) {
      if (intakeYearClosed(option.value) && !option.disabled) option.disabled = true;
    });
    if (!intakeYearClosed(select.value)) return;
    enforcingClosedIntake = true;
    try {
      var fallback = openIntakeYearFallback();
      if (fallback) setSelectOrTextValue(FIELD_SELECTORS.intakeYear, fallback);
      else clearSelectValue(select);
      clearSelectValue(q(FIELD_SELECTORS.yearLevel));
    } finally {
      enforcingClosedIntake = false;
    }
  }
  var intakeGateAnswered = null;
  function intakeYearGateEnabled() {
    return featureEnabled("intakeYearGate");
  }
  var INTAKE_GATE_ANIMATIONS = ["fade", "wipe-radial", "wipe-left"];
  function intakeYearAnimationStyle() {
    var style = settingValue("animationStyle");
    return INTAKE_GATE_ANIMATIONS.indexOf(style) === -1 ? "fade" : style;
  }
  function injectIntakeYearGateStyles() {
    if (document.getElementById("contour-intake-gate-styles")) return;
    var style = document.createElement("style");
    style.id = "contour-intake-gate-styles";
    var gate = ".hs-form ." + INTAKE_GATE_CLASS;
    var tile = gate + "__tile";
    var study = ".hs-form." + INTAKE_GATE_ON_CLASS + ' .contour-section-box[data-contour-section="study"]';
    var feed = "cubic-bezier(.22,.61,.36,1)";
    // The blue arrives under the pointer, on keyboard focus and on the pick;
    // the white only on the pick.
    // The white takes longer than the blue: the pick is the moment to be
    // enjoyed, the hover only a reply to the pointer (Amrit, 8 Sep 2026).
    function feedRules(styleName, resting, arrived, blueSeconds, whiteSeconds) {
      var scope = gate + "--anim-" + styleName + " ";
      var scopedTile = scope + "." + INTAKE_GATE_CLASS + "__tile";
      var blue = " ." + INTAKE_GATE_CLASS + "__art-blue";
      var white = " ." + INTAKE_GATE_CLASS + "__art-white";
      return scope + "." + INTAKE_GATE_CLASS + "__art-feed { " + resting + " }" +
        scope + "." + INTAKE_GATE_CLASS + "__art-blue { transition-duration: " + blueSeconds + "s; }" +
        scope + "." + INTAKE_GATE_CLASS + "__art-white { transition-duration: " + whiteSeconds + "s; }" +
        scopedTile + ":hover" + blue + ", " + scopedTile + ":focus-visible" + blue + ", " + scopedTile + '[aria-checked="true"]' + blue + ", " + scopedTile + '[aria-checked="true"]' + white + " { " + arrived + " }";
    }
    style.textContent = "" +
      // Everything under the gate waits. display rather than visibility so the
      // page has no phantom height to scroll into; the banners a return visit
      // puts above the gate stay, they are about the visitor, not the answer.
      ".hs-form." + INTAKE_GATE_PENDING_CLASS + " > :not(." + INTAKE_GATE_CLASS + "):not(.contour-prefill-banner):not(.contour-restore-banner) { display: none !important; }" +
      // The question inside the card sits where a field label would, one step
      // up in size: it is the card's only question.
      gate + "__question { display: block; margin: 0 0 14px; font-size: 15px; font-weight: 600; line-height: 1.35; color: #0C3166; }" +
      gate + "__tiles { display: flex; flex-direction: row; flex-wrap: nowrap; gap: 1.25rem; margin: 0; padding: 0; }" +
      // The Student / Guardian card, restated as a button: same border, same
      // radius, same navy fill on selection. The surface holds white until
      // the pick; the pointer is answered by the outline going navy, not by
      // the surface changing (Amrit, 8 Sep 2026). A button rather than a
      // hidden radio so HubSpot never sees a field it did not define. Inside
      // the card the surface is the form's cream, the well colour the inputs
      // and the unpicked Student / Guardian card sit in (Amrit, 8 Sep 2026).
      tile + " { position: relative; flex: 1 1 0%; min-width: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; box-sizing: border-box; margin: 0; padding: 26px 16px 22px; border: 1px solid rgba(12, 49, 102, 0.14); border-radius: 1rem; background: #FFF9F1; color: #0C3166; font: inherit; text-align: center; cursor: pointer; appearance: none; -webkit-appearance: none; transition: background-color .3s ease, border-color .2s ease, color .3s ease, transform .15s ease, box-shadow .2s ease; }" +
      tile + ":hover { border-color: #0C3166; box-shadow: 0 0 0 1px #0C3166; transform: translateY(-1px); }" +
      tile + ":active { transform: scale(0.985); }" +
      // A closed intake: greyed like an ineligible program card, and deaf to
      // the pointer so the hover fill never suggests it can be picked.
      tile + "--closed { opacity: 0.5; filter: grayscale(1); pointer-events: none; box-shadow: none; transform: none; }" +
      tile + ":focus { outline: none; }" +
      tile + ":focus-visible { border-color: #0540F2; box-shadow: 0 0 0 3px rgba(5, 64, 242, 0.18); }" +
      // Picked in the program cards' #005FCC rather than the navy: the
      // card's own band above, the Contact band below and the picked Student
      // card under that are all navy, and a navy tile between them made four
      // navy blocks in a column read as one mass. The form's dark green was
      // tried for the fill and sent back to the badge (Amrit, 8 Sep 2026).
      // Edge and ring follow the fill as they do on the cards.
      tile + '[aria-checked="true"] { background: #005FCC; border-color: #005FCC; box-shadow: 0 0 0 2px #005FCC; color: #FFFFFF; }' +
      tile + '[aria-checked="true"]:hover { box-shadow: 0 0 0 2px #005FCC; transform: none; }' +
      /* The year is the picture on this card. Three copies of the same figure
         in the page's own type, stacked:
           - the outline: the glyph stroked navy with its own fill painted on
             top (paint-order), so only the outer half of the stroke shows.
             Stroking type draws every contour, and where a "2" overlaps
             itself the seams showed as a star at its tail — the fill now
             covers them, and the line is vector, so it is the same width
             everywhere (the raster ring it replaces was not);
           - a Contour-blue fill that fades in, slowly, under the pointer;
           - a white fill that fades in the same way on the pick, over the
             blue, while the outline fades away — the picked year reads as
             one solid white figure cut out of the blue (Amrit, 8 Sep 2026;
             a centre-out wipe was tried first and read as busy). */
      gate + "__art { position: relative; display: block; width: 180px; height: 74px; }" +
      gate + "__art-layer { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; display: block; }" +
      // The figures are set in Polysans Bulky, the site's own heading face
      // (the Webflow page's --_typography---font-styles--heading), so the
      // year speaks in the site's headline voice rather than the form's Inter
      // (team via Amrit, 8 Sep 2026; Inter's 6 closed its gap under the
      // stroke, and Oswald and Momo Trust Display were tried in between).
      // Declared by loadIntakeYearFont from the same Webflow CDN file the
      // page uses, so it also renders off the page; Inter stands in until it
      // lands. Polysans is wide: at 64 the four figures ran 173 units across
      // the 150-unit box and inside a phone tile's padding, so they are set
      // at 58, which keeps them within the tile's own 10px on a 390 screen,
      // with a hair of tracking and a 3.6 stroke of which the outer 1.8
      // shows.
      gate + "__art text { font-family: 'Polysans Bulky', Inter, Arial, sans-serif; font-weight: 700; font-size: 58px; letter-spacing: 0.01em; }" +
      gate + "__art-outline text { fill: #FFF9F1; stroke: #0C3166; stroke-width: 3.6; stroke-linejoin: round; paint-order: stroke fill; transition: stroke .15s ease, stroke-width .15s ease; }" +
      // Picked, the outline snaps to white first, then the white fill takes
      // its time filling it in — the drawn figure is white from the first
      // frame and the ink arrives after (Amrit, 8 Sep 2026). With the edge
      // settled before the fill moves, every frame of the fade stays crisp.
      // The outer half of the white stroke is what keeps the solid year from
      // reading thin, but it does not need the idle figure's 3.6 to do it:
      // white on blue blooms, and the stroke sits under a fill of the same
      // white, so every unit of it is added mass and nothing else. At 3.6 the
      // picked year closed its own counters — the 0 and the 2's tail choked
      // (Amrit, 8 Sep 2026). At 2 the outer 1 still shows, which holds the
      // figure at very near the idle one's footprint (outer 1.8 of navy) so
      // the pair keep the same size side by side. The width eases with the
      // colour rather than snapping with it.
      tile + '[aria-checked="true"] .' + INTAKE_GATE_CLASS + "__art-outline text { stroke: #FFFFFF; stroke-width: 2; }" +
      // Three ways for the fill to arrive, chosen by the animationStyle
      // setting (a class on the card). Each style states its own resting and
      // arrived values, so switching never leaves a property behind.
      feedRules("fade", "opacity: 0; transition: opacity .75s " + feed + ";", "opacity: 1;", 0.75, 1.2) +
      feedRules("wipe-radial", "clip-path: circle(0% at 50% 50%); transition: clip-path .85s " + feed + ";", "clip-path: circle(80% at 50% 50%);", 0.85, 1.3) +
      feedRules("wipe-left", "clip-path: inset(-6px 100% -6px -6px); transition: clip-path .85s ease;", "clip-path: inset(-6px);", 0.85, 1.2) +
      gate + "__art-blue text { fill: #007AFF; }" +
      gate + "__art-white text { fill: #FFFFFF; }" +

      "@media (prefers-reduced-motion: reduce) { " + gate + "__art-feed, " + gate + "__art-outline text, " + tile + " { transition: none; } }" +
      ".contour-sr-only { position: absolute !important; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }" +
      gate + "__hint { display: block; font-size: 13.5px; font-weight: 500; line-height: 1.3; color: #6b7280; transition: color .3s ease; }" +
      tile + '[aria-checked="true"] .' + INTAKE_GATE_CLASS + "__hint { color: rgba(255, 255, 255, 0.78); }" +
      // The confirmation disc, navy rather than the form's usual blue: on
      // the blue tile a blue disc vanished into it, and navy is the one
      // colour in the palette that stands off both the tile and the white
      // figure (the form's dark green was tried and sent back, Amrit, 8 Sep
      // 2026). Tucked in on the top-right corner with a white ring, the way
      // the program cards' badge sits, and the same size on every width
      // (Amrit, 8 Sep 2026); the phone gap between the tiles widens to give
      // it room past the neighbour.
      // Sized to the viewport between 26px on a phone and 36px on a wide
      // screen, and a third out rather than half — a little further down
      // and in from the corner (Amrit, 8 Sep 2026); the offsets are derived
      // from the size.
      gate + "__tick { --contour-tick: clamp(26px, 3vw, 36px); position: absolute; top: calc(var(--contour-tick) * -0.34); right: calc(var(--contour-tick) * -0.34); display: none; align-items: center; justify-content: center; width: var(--contour-tick); height: var(--contour-tick); box-sizing: border-box; border-radius: 50%; border: 2px solid #FFFFFF; background: #0C3166; color: #FFFFFF; }" +
      // The tick fills most of the disc, and heavier: a 46% hairline read
      // as a speck on the phone size (Amrit, 8 Sep 2026).
      gate + "__tick svg { display: block; width: 66%; height: 66%; }" +
      tile + '[aria-checked="true"] .' + INTAKE_GATE_CLASS + "__tick { display: flex; }" +
      "@media (prefers-reduced-motion: no-preference) { " + tile + '[aria-checked="true"] .' + INTAKE_GATE_CLASS + "__tick { animation: contour-badge-in 260ms " + REVEAL_EASE + " both; } }" +
      // The note under the pair, where the dropdown's helper text used to be.
      gate + " .contour-intake-year-note { margin-top: 14px; }" +
      // Phones: the pair shares the row, the way the Student / Guardian cards
      // do, so the room comes out of the padding and the type.
      "@media screen and (max-width: 767px) {" +
      " " + gate + "__tiles { gap: 16px; }" +
      " " + tile + " { padding: 20px 10px 18px; gap: 6px; border-radius: 14px; }" +
      " " + gate + "__art { width: 124px; height: 51px; }" +
      " " + gate + "__hint { font-size: 12.5px; }" +
      "}" +
      "@media screen and (max-width: 360px) {" +
      " " + gate + "__tiles { gap: 14px; }" +
      " " + tile + " { padding: 16px 6px 14px; }" +
      " " + gate + "__art { width: 104px; height: 43px; }" +
      "}" +
      // With the intake year gone from Academic Details, Year Level was left
      // alone in the right half of its row and Location alone above it. The
      // two share one row now (Amrit, 7 Sep 2026). HubSpot renders them in
      // separate fieldsets, and Location's carries its dependent Region /
      // Country fields, so nothing is moved: the card's content becomes a
      // two-column grid, Location's fieldset takes the left column, Year
      // Level's the right, and every other row spans both. Region and
      // Country, when they appear, stack under Location in its column.
      // The gutter is the page's own two-column gutter (0.75rem). Desktop
      // only — under 768px the page stacks every column anyway.
      "@media screen and (min-width: 768px) {" +
      " " + study + " .contour-section-box__content-inner { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 0.75rem; align-items: start; }" +
      " " + study + " .contour-section-box__content-inner > * { grid-column: 1 / -1; min-width: 0; }" +
      " " + study + ' .contour-section-box__content-inner > fieldset:has([name="state_territory_country"]) { grid-column: 1; }' +
      " " + study + ' .contour-section-box__content-inner > fieldset:has([name="year_level"]) { grid-column: 2; }' +
      // Year Level was the second of two columns; it fills its fieldset now.
      " " + study + ' .contour-section-box__content-inner > fieldset:has([name="year_level"]) > .hs-form-field { width: 100% !important; float: none !important; padding-right: 0 !important; }' +
      "}";
    document.head.appendChild(style);
  }
  // The label HubSpot renders for the field, minus its required mark, so the
  // wording stays whatever the form editor says it is.
  function intakeYearQuestionText(select) {
    var wrap = fieldWrapper(select);
    var label = wrap && wrap.querySelector("label");
    if (!label) return INTAKE_GATE_QUESTION_FALLBACK;
    var clone = label.cloneNode(true);
    var marks = clone.querySelectorAll(".hs-form-required");
    for (var i = 0; i < marks.length; i++) marks[i].parentNode.removeChild(marks[i]);
    var text = (clone.textContent || "").replace(/\s+/g, " ").trim();
    return text || INTAKE_GATE_QUESTION_FALLBACK;
  }
  // Captions read off the clock rather than being written in, so the pair
  // stays right when the options roll over. Kept to one short line each of
  // matching length, so the tiles hold the same height on a phone; the
  // longer advice lives in the note under the pair (Amrit, 7 Sep 2026).
  function intakeYearHint(value) {
    var year = parseInt(value, 10);
    if (!year) return "";
    var now = new Date().getFullYear();
    if (year === now) return "Join for the rest of this year";
    if (year === now + 1) return "Early starts from November " + now;
    return "";
  }
  var SVG_NS = "http://www.w3.org/2000/svg";
  function intakeYearArt(label) {
    function layer(classes) {
      var svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", INTAKE_GATE_CLASS + "__art-layer " + classes.map(function (cls) {
        return INTAKE_GATE_CLASS + "__" + cls;
      }).join(" "));
      svg.setAttribute("viewBox", "0 0 150 62");
      svg.setAttribute("focusable", "false");
      var text = document.createElementNS(SVG_NS, "text");
      text.setAttribute("x", "75");
      text.setAttribute("y", "53");
      text.setAttribute("text-anchor", "middle");
      text.textContent = label;
      svg.appendChild(text);
      return svg;
    }
    var art = document.createElement("span");
    art.className = INTAKE_GATE_CLASS + "__art";
    art.setAttribute("aria-hidden", "true");
    art.appendChild(layer(["art-outline"]));
    art.appendChild(layer(["art-feed", "art-blue"]));
    art.appendChild(layer(["art-feed", "art-white"]));
    return art;
  }
  function intakeYearOptions(select) {
    return Array.prototype.filter.call(select.options, function (opt) {
      return opt.value !== "";
    }).map(function (opt) {
      return { value: opt.value, label: opt.textContent.trim() || opt.value };
    });
  }
  // The figures' face: the Webflow page's own Polysans Bulky file, the one
  // weight the site declares.
  var INTAKE_GATE_FONT_SRC = "https://cdn.prod.website-files.com/696ed06d2e62378f0a51f2d4/6982c51839ccd087e99f8077_%20PolySans%20Bulky.otf";
  function loadIntakeYearFont() {
    if (document.getElementById("contour-intake-gate-font")) return;
    // The same @font-face the Webflow stylesheet carries, so on the page it
    // is a no-op and off it (the local test page) the year still renders.
    var style = document.createElement("style");
    style.id = "contour-intake-gate-font";
    style.textContent = "@font-face { font-family: 'Polysans Bulky'; src: url(" + INTAKE_GATE_FONT_SRC + ") format('opentype'); font-weight: 700; font-style: normal; font-display: swap; }";
    document.head.appendChild(style);
  }
  function renderIntakeYearGate() {
    if (!intakeYearGateEnabled()) return;
    var select = q(FIELD_SELECTORS.intakeYear);
    if (!select || formRoot.querySelector("." + INTAKE_GATE_CLASS)) return;
    var options = intakeYearOptions(select);
    if (options.length === 0) return;
    loadIntakeYearFont();
    injectIntakeYearGateStyles();
    var gate = document.createElement("div");
    gate.className = INTAKE_GATE_CLASS + " contour-section-box contour-section-box--intake " + INTAKE_GATE_CLASS + "--anim-" + intakeYearAnimationStyle();
    gate.setAttribute("data-contour-complete", "0");
    // The header is the section cards' own: status disc, title, one-line
    // summary once folded, pencil to reopen, dash to fold.
    var header = document.createElement("button");
    header.type = "button";
    header.className = "contour-section-box__header";
    header.setAttribute("aria-expanded", "true");
    header.innerHTML = '<span class="contour-section-box__status" aria-hidden="true"><svg viewBox="0 0 24 24" width="11" height="11" focusable="false"><path d="M20 6.5L9 17.5l-5-5" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<span class="contour-section-box__title"></span>' +
      '<span class="contour-section-box__summary"></span>' +
      '<span class="contour-section-box__action"><svg viewBox="0 0 24 24" width="15" height="15" focusable="false" aria-hidden="true"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="contour-sr-only">Edit</span></span>' +
      '<span class="contour-section-box__collapse"><svg viewBox="0 0 24 24" width="15" height="15" focusable="false" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg><span class="contour-sr-only">Collapse</span></span>';
    header.querySelector(".contour-section-box__title").textContent = headerLabel(INTAKE_GATE_TITLE);
    header.addEventListener("click", function () {
      if (!intakeGateAnsweredNow()) return;
      var folded = gate.classList.contains(INTAKE_GATE_FOLDED_CLASS);
      intakeGateEditing = folded;
      // A fold the visitor asked for holds through the section passes that
      // would otherwise open an answered card the form has not moved on from.
      intakeGateManualFold = !folded;
      setIntakeGateFolded(!folded);
      if (!folded) return;
      // Focus lands once the fold has opened: the content is visibility:
      // hidden while shut, and its transition is shared with the way open.
      setTimeout(function () {
        var checked = gate.querySelector("." + INTAKE_GATE_CLASS + '__tile[aria-checked="true"]') || gate.querySelector("." + INTAKE_GATE_CLASS + "__tile");
        if (checked) focusQuietly(checked);
      }, prefersReducedMotion() ? 0 : 320);
    });
    gate.appendChild(header);
    var content = document.createElement("div");
    content.className = "contour-section-box__content";
    var inner = document.createElement("div");
    inner.className = "contour-section-box__content-inner " + INTAKE_GATE_CLASS + "__body-inner";
    content.appendChild(inner);
    var questionId = "contour-intake-gate-question";
    var question = document.createElement("span");
    question.id = questionId;
    question.className = INTAKE_GATE_CLASS + "__question";
    question.textContent = intakeYearQuestionText(select);
    inner.appendChild(question);
    var tiles = document.createElement("div");
    tiles.className = INTAKE_GATE_CLASS + "__tiles";
    tiles.setAttribute("role", "radiogroup");
    tiles.setAttribute("aria-labelledby", questionId);
    options.forEach(function (option) {
      var tile = document.createElement("button");
      tile.type = "button";
      tile.className = INTAKE_GATE_CLASS + "__tile";
      tile.setAttribute("role", "radio");
      tile.setAttribute("aria-checked", "false");
      tile.setAttribute("data-contour-intake-year", option.value);
      tile.appendChild(intakeYearArt(option.label));
      var year = document.createElement("span");
      year.className = "contour-sr-only";
      year.textContent = option.label;
      tile.appendChild(year);
      var closed = intakeYearClosed(option.value);
      if (closed) {
        tile.disabled = true;
        tile.setAttribute("aria-disabled", "true");
        tile.classList.add(INTAKE_GATE_CLASS + "__tile--closed");
      }
      var hint = closed ? option.label + " intake closed" : intakeYearHint(option.value);
      if (hint) {
        var hintEl = document.createElement("span");
        hintEl.className = INTAKE_GATE_CLASS + "__hint";
        hintEl.textContent = hint;
        tile.appendChild(hintEl);
      }
      if (featureEnabled("intakeYearBadge")) {
        var tick = document.createElement("span");
        tick.className = INTAKE_GATE_CLASS + "__tick";
        tick.setAttribute("aria-hidden", "true");
        tick.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" focusable="false"><path d="M20 6.5L9 17.5l-5-5" fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        tile.appendChild(tick);
      }
      tile.addEventListener("click", function () {
        chooseIntakeYear(option.value);
      });
      tiles.appendChild(tile);
    });
    // Arrow keys move between the tiles the way they do between radios; the
    // click handler does the choosing, so Space and Enter come for free.
    tiles.addEventListener("keydown", function (e) {
      var keys = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
      if (!(e.key in keys)) return;
      var all = Array.prototype.slice.call(tiles.querySelectorAll("." + INTAKE_GATE_CLASS + "__tile")).filter(function (tile) {
        return !tile.disabled;
      });
      var at = all.indexOf(document.activeElement);
      if (at === -1) return;
      e.preventDefault();
      var next = all[(at + keys[e.key] + all.length) % all.length];
      next.focus();
      chooseIntakeYear(next.getAttribute("data-contour-intake-year"));
    });
    inner.appendChild(tiles);
    gate.appendChild(content);
    formRoot.insertBefore(gate, formRoot.firstChild);
    formRoot.classList.add(INTAKE_GATE_ON_CLASS);
    watchContactForIntakeGate();
    syncIntakeYearGate();
  }
  // Pressing the folded header reopens the tiles; the next pick folds them
  // again.
  var intakeGateEditing = false;
  // Set for the length of a tile pick, so the sync can tell a fold owed to a
  // choice made on the page — which waits for the tick to have its moment —
  // from one owed to the form moving on, which happens at once.
  var intakeGatePicking = false;
  var intakeGateFoldTimer = null;
  /* When the card folds. Not on the pick: the answer stays in view, tiles and
     all, until the visitor turns to Contact Information — the first press,
     keystroke or answer on any of its fields is what puts the question
     behind them, and the card folds to its summary line then (Amrit, 8 Sep
     2026; it first waited for Academic Details to unlock, which left the
     tiles on screen through the whole of the first card). Academic Details
     unlocking still counts: a pre-fill unlocks every card, so it arrives
     folded, and a restored draft folds if it had got that far. Without the
     stepper (staff mode) there is nothing to wait for, so an answered card
     may fold. The header is ahead of all this — it answers a press, and
     shows the dash, from the moment there is an answer. */
  var intakeGateContactTouched = false;
  var intakeGateManualFold = false;
  function intakeGateAnsweredNow() {
    var select = q(FIELD_SELECTORS.intakeYear);
    return !!select && !!select.value;
  }
  function intakeGateFoldable() {
    if (!intakeGateAnsweredNow()) return false;
    if (!stepModeEnabled() || intakeGateContactTouched) return true;
    // Academic Details unlocking folds the card only on arrival — a pre-fill
    // or restored draft that lands with it unlocked. Once the visitor is
    // working the form the card stays open until they fold it themselves:
    // finishing Contact (the phone number is usually the last field) used to
    // fold it under them, the same complaint the contact-touch flag answered
    // (Angad, 1 Oct 2026).
    return !stepUserActed && !!sectionUnlocked.study;
  }
  // The contact card's fields are watched from the form root, on capture:
  // HubSpot re-renders the fields themselves, and the person pills are
  // buttons, not fields. isTrusted keeps the form's own dispatched prefill
  // events from counting as the visitor's move, and the depth counter keeps
  // out the ones the browser raises for the form's own click() calls — the
  // Student default arrives as a trusted change on the contact type (see
  // setCheckboxChecked). Click rather than pointerdown: the card folding above the field
  // shifts the page, and after the click has landed that is only a scroll
  // the anchor below holds, not a press that misses. The card's own header
  // is a fold, not an answer, so it is left out.
  var intakeGateContactWatched = false;
  function watchContactForIntakeGate() {
    if (intakeGateContactWatched || !formRoot) return;
    intakeGateContactWatched = true;
    function onContact(e) {
      if (!featureEnabled("intakeYearAutoFoldOnContact")) return;
      if (!e.isTrusted || isProgrammaticEdit()) return;
      var gate = formRoot.querySelector("." + INTAKE_GATE_CLASS);
      if (!gate || gate.classList.contains(INTAKE_GATE_FOLDED_CLASS)) return;
      var target = e.target;
      if (!target || !target.closest) return;
      if (target.closest(".contour-section-box__header")) return;
      if (sectionIdForNode(target) !== "contact") return;
      intakeGateContactTouched = true;
      // Reopening the card to look at the year and then turning back to the
      // contact fields is the visitor done with it again.
      intakeGateEditing = false;
      var box = target.closest(".contour-section-box");
      withScrollAnchor(function () {
        syncIntakeYearGate();
        return gate.classList.contains(INTAKE_GATE_FOLDED_CLASS);
      }, box ? { el: box, top: box.getBoundingClientRect().top } : null);
    }
    ["click", "keydown", "input", "change"].forEach(function (type) {
      formRoot.addEventListener(type, onContact, true);
    });
  }
  function setIntakeGateFolded(folded) {
    var gate = formRoot && formRoot.querySelector("." + INTAKE_GATE_CLASS);
    if (!gate) return;
    if (intakeGateFoldTimer) {
      clearTimeout(intakeGateFoldTimer);
      intakeGateFoldTimer = null;
    }
    if (gate.classList.contains(INTAKE_GATE_FOLDED_CLASS) !== folded) gate.classList.toggle(INTAKE_GATE_FOLDED_CLASS, folded);
    var header = gate.querySelector(".contour-section-box__header");
    var expanded = folded ? "false" : "true";
    if (header && header.getAttribute("aria-expanded") !== expanded) header.setAttribute("aria-expanded", expanded);
  }
  function updateIntakeGateHeader(gate, value) {
    var summary = gate.querySelector(".contour-section-box__summary");
    var hint = value ? intakeYearHint(value) : "";
    var summaryText = value ? [value, hint].filter(Boolean).join(" · ") : "";
    if (summary && summary.textContent !== summaryText) summary.textContent = summaryText;
    var complete = value ? "1" : "0";
    if (gate.getAttribute("data-contour-complete") !== complete) gate.setAttribute("data-contour-complete", complete);
    var header = gate.querySelector(".contour-section-box__header");
    var togglable = intakeGateAnsweredNow();
    if (header && header.classList.contains("contour-section-box__header--togglable") !== togglable) header.classList.toggle("contour-section-box__header--togglable", togglable);
  }
  function chooseIntakeYear(value) {
    var select = q(FIELD_SELECTORS.intakeYear);
    if (!select || select.value === value || intakeYearClosed(value)) return;
    // Programmatic on purpose: the setter's change event is what runs the
    // evaluators, and the draft and step logic are told about the visitor's
    // act directly here rather than through an event they would discount.
    intakeGateEditing = false;
    intakeGatePicking = true;
    try {
      setSelectOrTextValue(FIELD_SELECTORS.intakeYear, value);
      stepInteracted = stepUserActed = true;
      stepPinnedId = null;
      noteVisitorDraftEdit();
      syncIntakeYearGate();
    } finally {
      intakeGatePicking = false;
    }
  }
  // Tiles, header and form visibility follow the select — the one source of
  // truth — and every write below is guarded, since this runs from the
  // section pass and from evaluators the form's MutationObserver re-fires
  // (see enforceContactTypeLayout).
  function syncIntakeYearGate() {
    if (!formRoot) return;
    enforceClosedIntakeYears();
    enforceLinkPresets();
    var gate = formRoot.querySelector("." + INTAKE_GATE_CLASS);
    if (!gate) return;
    var select = q(FIELD_SELECTORS.intakeYear);
    var value = select ? select.value : "";
    // The dropdown's wrapper stays hidden through HubSpot's re-renders, which
    // hand back a fresh, visible node.
    if (select) {
      var wrap = fieldWrapper(select);
      if (wrap && wrap.style.display !== "none") hideFieldWrapper(select);
    }
    Array.prototype.forEach.call(gate.querySelectorAll("." + INTAKE_GATE_CLASS + "__tile"), function (tile) {
      var checked = !!value && tile.getAttribute("data-contour-intake-year") === value;
      var want = checked ? "true" : "false";
      if (tile.getAttribute("aria-checked") !== want) tile.setAttribute("aria-checked", want);
      // Roving tabindex: the chosen tile (or the first, before a choice) is
      // the group's one tab stop.
      var stop = checked || (!value && tile === gate.querySelector("." + INTAKE_GATE_CLASS + "__tile:not([disabled])"));
      var tab = stop ? "0" : "-1";
      if (tile.getAttribute("tabindex") !== tab) tile.setAttribute("tabindex", tab);
    });
    var answered = !!value;
    updateIntakeGateHeader(gate, value);
    var folded = gate.classList.contains(INTAKE_GATE_FOLDED_CLASS);
    if (!answered) {
      intakeGateEditing = false;
      intakeGateManualFold = false;
      if (folded) setIntakeGateFolded(false);
    } else if (!intakeGateFoldable()) {
      // Answered, but the form has not moved on: open, unless the visitor
      // folded it themselves with the header's dash.
      if (folded && !intakeGateManualFold) setIntakeGateFolded(false);
    } else if (!intakeGateEditing && !folded && !intakeGateFoldTimer) {
      // A fold already on the timer is left to it: the section pass that
      // follows a pick lands here a tick later and would otherwise fold at
      // once, ahead of the tick and without the hand-off of focus.
      if (intakeGatePicking) {
        // A pick with the form already moved on (the visitor came back to
        // change the year): long enough for the tick to land and be seen
        // before the card folds, and the header then takes focus so a
        // keyboard is not left on a control that has just gone.
        if (!intakeGateFoldTimer) intakeGateFoldTimer = setTimeout(function () {
          intakeGateFoldTimer = null;
          if (!intakeGateFoldable() || intakeGateEditing) return;
          var hadFocus = gate.contains(document.activeElement);
          setIntakeGateFolded(true);
          var header = gate.querySelector(".contour-section-box__header");
          if (hadFocus && header) focusQuietly(header);
        }, prefersReducedMotion() ? 0 : 420);
      } else {
        // An arrival fold holds like one the visitor made, so the passes
        // after their first move, when it stops counting as foldable, leave
        // it shut rather than spring it open.
        intakeGateManualFold = true;
        setIntakeGateFolded(true);
      }
    }
    var pending = formRoot.classList.contains(INTAKE_GATE_PENDING_CLASS);
    if (!answered && !pending) formRoot.classList.add(INTAKE_GATE_PENDING_CLASS);
    if (answered && pending) {
      formRoot.classList.remove(INTAKE_GATE_PENDING_CLASS);
      // The form arriving under the answer: each top-level piece in turn, the
      // same cascade a pre-filled return plays. Only for a pick made on the
      // page — a form that starts answered (draft, pre-fill) has its own
      // entrance.
      if (intakeGateAnswered === false) {
        var delay = 0;
        Array.prototype.forEach.call(formRoot.children, function (node) {
          if (node === gate || !node.style || node.style.display === "none") return;
          playReveal(node, delay);
          delay += 70;
        });
      }
    }
    intakeGateAnswered = answered;
  }
  function prefillDefaultIntakeYearOffered() {
    var select = q(FIELD_SELECTORS.intakeYear);
    return !!select && intakeYearOptions(select).some(function (option) {
      return option.value === PREFILL_DEFAULT_INTAKE_YEAR;
    });
  }
  // See initPrefetchFromUrl. Fills the record's blank before it is applied;
  // a year the record does name, even one the form no longer offers, is left
  // for applyPrefill to handle as it always has.
  function fillIntakeYearForPrefillRecord(contact) {
    if (!intakeYearGateEnabled() || !contact) return;
    if (contact.which_year_are_you_interested_in_tutoring_for_) return;
    if (!prefillDefaultIntakeYearOffered()) return;
    contact.which_year_are_you_interested_in_tutoring_for_ = PREFILL_DEFAULT_INTAKE_YEAR;
  }
  // The fetch-failed path has no record to fill, so the select is written
  // directly. Retried the way defaultContactTypeToStudent is: HubSpot's embed
  // re-renders shortly after the form is ready and can drop a value written
  // synchronously, so it is checked and re-applied a few times.
  function defaultIntakeYearForPrefillLink(tries) {
    if (!intakeYearGateEnabled()) return;
    if (tries === undefined) tries = 4;
    var select = q(FIELD_SELECTORS.intakeYear);
    if (!select || select.value) return;
    if (!prefillDefaultIntakeYearOffered()) return;
    setSelectOrTextValue(FIELD_SELECTORS.intakeYear, PREFILL_DEFAULT_INTAKE_YEAR);
    syncIntakeYearGate();
    if (tries > 0) setTimeout(function () {
      defaultIntakeYearForPrefillLink(tries - 1);
    }, 250);
  }
  function ensureDividerBefore(fieldEl, id) {
    if (!fieldEl) return;
    var wrap = fieldWrapper(fieldEl);
    if (!wrap || !wrap.parentNode) return;
    if (formRoot.querySelector("#" + id)) return;
    var divider = document.createElement("hr");
    divider.id = id;
    divider.className = "contour-section-divider";
    wrap.parentNode.insertBefore(divider, wrap);
  }
  // Staff answer the referral code before saying how the family reached us.
  // The live form already orders them that way; the staging form
  // (35860477…) has how_did_they_contact_us first. Top-level fieldsets move
  // safely — React only removes those at unmount, unlike dependent fields.
  function ensureReferralCodeBeforeContactMethod() {
    var code = fieldWrapper(q(FIELD_SELECTORS.referralCodeEntered));
    var contact = fieldWrapper(q(FIELD_SELECTORS.contactMethod));
    if (!code || !contact) return;
    var codeRow = code.closest("fieldset") || code;
    var contactRow = contact.closest("fieldset") || contact;
    if (codeRow === contactRow || !contactRow.parentNode) return;
    if (codeRow.compareDocumentPosition(contactRow) & Node.DOCUMENT_POSITION_FOLLOWING) return;
    contactRow.parentNode.insertBefore(codeRow, contactRow);
  }
  function init(formElement) {
    formRoot = formElement;
    enhanceProgramInterestCards();
    enhanceInterestedSubjectsCategories();
    injectFormWidthStyles();
    injectSubjectTileStyles();
    injectDisabledFieldStyles();
    injectErrorVisibilityStyles();
    injectErrorRollupStyles();
    injectMotionStyles();
    watchErrorRollup();
    enhanceSchoolSearch();
    watchSchoolFieldRerender();
    injectRegionStyles();
    enhanceRegionField();
    watchRegionField();
    enhanceCampusLabels();
    bindGlenCampusSync();
    initCampusMapHover();
    renderIntakeYearGate();
    enforceClosedIntakeYears();
    ensureIntakeYearNote();
    ensureDividerBefore(q(FIELD_SELECTORS.programInterest), "contour-divider-program-interest");
    // Sits between the "Your Subjects" summary box and Preferred Campuses —
    // the summary is inserted directly after the subjects field, so a
    // divider before the campus field lands right after it (Amitav).
    ensureDividerBefore(q(FIELD_SELECTORS.campus), "contour-divider-campus");
    ensureDividerBefore(q(FIELD_SELECTORS.referral), "contour-divider-referral");
    ensureReferralCodeBeforeContactMethod();
    fixRadioCardClickArea();
    guardLockedCampusOptions();
    fixCheckboxCardClickArea();
    fixProgramCardClickArea();
    enforceContactTypeLayoutIfPresent();
    enhanceContactTypeIllustrations();
    updateGuardianFieldLabels();
    onContactTypeChange(updateGuardianFieldLabels);
    // Before the first registerSubmitValidator() call binds runSubmitGate, so
    // an email lookup still in flight holds the submit ahead of the gate.
    bindEmailVerifyPendingGate();
    bindStudentRecognitionPendingGate();
    enforceAllContactFormatValidation();
    injectStudentPhoneStyles();
    enhanceStudentPhoneField();
    watchStudentPhoneField();
    enforceStudentPhoneValidation();
    enforceGuardianStudentEmailValidation();
    enforceEmailDeliverabilityValidation();
    enforceStudentEmailRecognition();
    // enforceDuplicateEmailValidation(); // parked — see DUPLICATE EMAIL GUARD
    watchContactFields();
    enforceFieldRequiredValidation("programInterest", "Please select a program.", "contour-program-interest-error", anyProgramInterestOptionEligible);
    enforceFieldRequiredValidation("campus", "Please select a campus.", "contour-campus-error", isFieldWrapVisible);
    enforceFieldRequiredValidation("interestedSubjects", "Please select at least one subject.", "contour-subjects-error", isFieldWrapVisible);
    enforceHeldProgramLock();
    enforceProgramSubjectCoverageValidation();
    enforceFieldRequiredValidation("schoolText", "Please enter your school.", "contour-school-error", isFieldWrapVisible, schoolFieldSatisfied);
    enforceInternalOnlyFieldValidation();
    attachListeners();
    evaluateProgramInterestOptions();
    evaluateInterestedSubjectsOptions();
    evaluateCampusOptions();
    evaluateYearLevelOptions();
    evaluateSchoolFieldVisibility();
    evaluateIntakeYearDependents();
    evaluateInternalOnlyFields();
    watchInternalOnlyFields();
    renderWelcomeConsultation();
    renderSubjectSummary();
    renderUcatIntakeNote();
    // Last of the init-time stylesheets on purpose. The intake card wears the
    // section-box classes from first paint, and the cards' rules only win
    // their ties (the phone widget's pinned real input among them) by coming
    // after the phone styles injected above — which they did when the first
    // card was built after init, and must still.
    injectSectionBoxStyles();
    initDraftCache();
    applyReferralCodeFromUrl();
    initPrefetchFromUrl();
  }
  return {
    init: init
  };
}();
