# ResumeFilter

Upload PDF resumes, filter by required skill and minimum years of experience, and get a ranked list of matching candidates.

## Tech Stack

- **Frontend**: Plain HTML, CSS, vanilla JavaScript
- **Backend**: Python (Flask)
- **PDF parsing**: PyMuPDF (fitz)

## Project Structure

```
ResumeFilter/
├── app.py               ← Flask backend
├── requirements.txt     ← Python dependencies
├── templates/
│   └── index.html       ← Main page
├── static/
│   ├── css/style.css    ← Stylesheet
│   └── js/app.js        ← Frontend logic
└── uploads/             ← Temp folder (auto-created)
```

## Setup & Run

### 1. Install dependencies

```bash
pip install -r requirements.txt
```

### 2. Start the server

```bash
python app.py
```

### 3. Open in browser

```
http://localhost:5000
```

## How It Works

1. Upload one or more PDF resumes via drag-and-drop or file picker.
2. Enter a required skill (e.g. "Python") and optional minimum years of experience.
3. Click **Filter Candidates**.
4. The Flask backend extracts text from each PDF using PyMuPDF, checks for the skill keyword, and detects experience mentions.
5. Matching candidates are ranked by score; non-matching ones are listed with a rejection reason.

## Scoring

- **+5** for skill keyword found in resume
- **+N** for N years of experience detected
- **+bonus** (up to 5) for repeated skill mentions

## Notes

- Only `.pdf` files are accepted.
- Uploaded files are processed server-side and immediately deleted after analysis.
- Max upload size: 16 MB per file.
