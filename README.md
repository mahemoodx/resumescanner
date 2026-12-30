# ResumeLens V20

## Review one change at a time

Upload a text PDF, DOCX or TXT, or paste an English resume. Choose a target role or supply the job posting. Start Scanning opens the original report. Choose Open resume draft to see the original file and two equal estimates before editing. Select Generate AI resume and confirm Generate rewrite for an optional AI review.

The editor checks contact details, standard section headings, common English errors, mixed date formats, weak or long bullets, layout, keyword coverage and length. Entry-level one-page checking is on by default and can be switched off. Missing fields require your input. For each missing skill select Yes, I know this, type the skill you can demonstrate and accept, or skip. The editor never imports practice projects.

Review the reason and proposed wording, then accept or reject each item. The editor recalculates the score after each acceptance. You can undo the last edit, revisit skipped items and compare with the original file. Download updated report PDF saves the comparison, keyword differences, accepted edits, remaining checks and the new scoring breakdown. Download report PDF under the preview keeps the initial analysis separate.

A clean resume displays Your resume looks good. NO_CHANGES keeps the original file, including the original number of pages. PDFs are previewed directly. DOCX and TXT show extracted text alongside the original download. If you edit the extracted text on the input screen, that edited text becomes the new baseline. Files and decisions are kept in memory until refresh or a new scan.

Accepting any change produces a new single-column A4 file. Check the full preview, line order, contact details, dates and all claims before confirming accuracy. Download resume PDF requires a complete verified preview. If the draft overflows, edit the text or opt into multiple pages. A page is never silently truncated.

## Windows quick start

Extract the entire ZIP into a new folder. Install Node.js 24 and double-click Start-Windows.cmd. It installs the dependencies on first launch and creates .env if absent. Open http://127.0.0.1:5000. Keep the terminal open. To use Groq, edit GROQ_API_KEY in .env locally, save, stop the server with Ctrl+C and restart. Keep credentials out of screenshots and source control. Use a fresh key if an earlier one was exposed.

Alternatively, in PowerShell in the extracted folder run

    npm ci
    if (!(Test-Path .env)) { Copy-Item .env.example .env }
    npm run check:embeddings
    npm start

Run only one server at a time. Installing packages requires internet. In Linux CPU environments you can set ONNXRUNTIME_NODE_INSTALL_CUDA=skip before npm ci.


## Local and AI features

The local Node server uses the bundled Hugging Face MiniLM model for semantic comparison. Similarity is descriptive. It never establishes a skill. Run npm run start:ai instead of npm start to check the configured model and start with AI enabled. Keep GROQ_API_KEY in .env only. The self-contained public/index.html offers offline checks and PDF export without server features.

Generate AI resume sends the resume and target to the local Node server. The configured model receives the job, check names, keyword questions and selected excerpts for proofreading or shortening. Remove sensitive details before agreeing to AI use. The model can return NO_CHANGES. Its proposed edits must pass local checks and require individual acceptance. Neither the app nor the model can verify your actual experience.

## Scoring and limits

The match estimate allocates 40 points to core skills and 25 to supporting keywords. If a group is empty its points move to the other group. Projects and internships earn 15, education 10, contact details and format 10. Editing checks are separate. More corrections may leave the score unchanged. Employers use different methods.

The checks use English patterns and a finite vocabulary. Contact validation only checks syntax. Some issues, including grammar, ambiguous day/month dates and nonstandard headings, may require manual editing. Layout detection uses PDF text positions, image operations and DOCX markup. A logo can look like a photo. Check tables and columns against the original. Image-only PDFs require OCR elsewhere. DOCX and text page counts are estimated with the A4 renderer. Bullets are measured in the new preview. The original can have different wrapping.

## Development

After changing the source, run npm run build and restart the server. Run npm test to exercise the scoring, local model, edit checks and simulated model responses. The current review flow is implemented in Builder.jsx, selective.mjs, ReportDownload.jsx and server.mjs. No live credentials are required for the tests.
