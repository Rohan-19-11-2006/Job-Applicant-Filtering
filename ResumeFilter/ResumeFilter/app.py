import os
import re
import json
from flask import Flask, request, jsonify, render_template
from werkzeug.utils import secure_filename
import fitz  # PyMuPDF

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16 MB max

ALLOWED_EXTENSIONS = {'pdf'}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def extract_text_from_pdf(filepath):
    """Extract all text from a PDF using PyMuPDF."""
    text = ""
    try:
        doc = fitz.open(filepath)
        for page in doc:
            text += page.get_text()
        doc.close()
    except Exception as e:
        text = ""
    return text


def extract_experience(text):
    """Try to extract years of experience from resume text."""
    patterns = [
        r'(\d+)\s*\+?\s*years?\s+of\s+experience',
        r'(\d+)\s*\+?\s*years?\s+experience',
        r'experience\s+of\s+(\d+)\s*\+?\s*years?',
        r'(\d+)\s*\+?\s*yrs?\s+of\s+experience',
        r'(\d+)\s*\+?\s*yrs?\s+experience',
    ]
    for pattern in patterns:
        match = re.search(pattern, text, re.IGNORECASE)
        if match:
            return int(match.group(1))
    # Fallback: look for any standalone year number
    match = re.search(r'(\d+)\s*\+?\s*years?', text, re.IGNORECASE)
    if match:
        return int(match.group(1))
    return 0


def analyze_resume(filename, text, required_skill, min_experience):
    """Analyze a resume for skill match and experience."""
    lower_text = text.lower()
    skill_match = required_skill.strip() != '' and required_skill.lower() in lower_text

    experience = extract_experience(text)

    score = 0
    if skill_match:
        score += 5
    score += experience

    # Count skill mentions for a richer score
    if skill_match:
        mentions = lower_text.count(required_skill.lower())
        score += min(mentions - 1, 5)  # bonus up to 5 for repeat mentions

    return {
        'fileName': filename,
        'skillMatch': skill_match,
        'experience': experience,
        'score': score,
        'selected': skill_match and experience >= min_experience,
        'rejectReason': '' if skill_match and experience >= min_experience
                        else ('Skill not found' if not skill_match
                              else f'Only {experience} yr(s) exp (need {min_experience})')
    }


@app.route('/')
def index():
    return render_template('index.html')


@app.route('/filter', methods=['POST'])
def filter_resumes():
    skill = request.form.get('skill', '').strip()
    min_experience = int(request.form.get('minExperience', 0) or 0)
    files = request.files.getlist('resumes')

    if not files or not skill:
        return jsonify({'error': 'Please provide resumes and a skill.'}), 400

    results = []
    for file in files:
        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)

            text = extract_text_from_pdf(filepath)
            candidate = analyze_resume(filename, text, skill, min_experience)
            results.append(candidate)

            # Clean up uploaded file
            os.remove(filepath)

    selected = sorted([r for r in results if r['selected']], key=lambda x: -x['score'])
    rejected = [r for r in results if not r['selected']]

    return jsonify({
        'selected': selected,
        'rejected': rejected,
        'total': len(results),
        'skill': skill,
        'minExperience': min_experience
    })


if __name__ == '__main__':
    os.makedirs('uploads', exist_ok=True)
    app.run(debug=True, port=5000)
