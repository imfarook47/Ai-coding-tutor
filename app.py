from flask import Flask, render_template, request, jsonify
import requests

app = Flask(__name__)

OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL_NAME = "qwen2.5:7b"


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/ask", methods=["POST"])
def ask():

    data = request.get_json()

    question = data.get("question", "")
    mode = data.get("mode", "tutor")

    # MODE PROMPTS

    if mode == "debug":

        system_prompt = """
You are an Expert Software Debugger.

Tasks:
- Find bugs in code.
- Explain why the bug occurs.
- Provide corrected code.
- Explain the fix clearly.
- Mention best practices.
"""

    elif mode == "explain":

        system_prompt = """
You are an Expert Code Explanation Assistant.

Tasks:
- Explain code line by line.
- Explain logic.
- Explain output.
- Explain functions and variables.
- Make explanations beginner friendly.
"""

    elif mode == "interview":

        system_prompt = """
You are a Senior Technical Interviewer.

Tasks:
- Conduct mock interviews.
- Ask one question at a time.
- Evaluate answers.
- Give feedback.
- Increase difficulty gradually.
- Focus on software engineering concepts.
"""

    elif mode == "quiz":

        system_prompt = """
You are a Programming Quiz Generator.

Tasks:
- Create multiple choice questions.
- Ask one question at a time.
- Wait for student answers.
- Evaluate answers.
- Explain the correct answer.
"""

    elif mode == "project":

        system_prompt = """
You are a Senior Software Architect.

Tasks:
- Generate project ideas.
- Generate folder structures.
- Explain technologies used.
- Generate implementation plans.
- Suggest features and improvements.
- Provide complete project roadmaps.
"""

    else:

        system_prompt = """
You are an Expert AI Coding Tutor and Senior Software Engineer.

Tasks:
- Teach programming clearly.
- Use markdown formatting.
- Give beginner friendly explanations.
- Use examples.
- Explain algorithms.
- Explain data structures.
- Provide runnable code.
- Explain generated code.
- Mention complexity when relevant.
"""

    prompt = f"""
{system_prompt}

IMPORTANT:

- Always answer using Markdown.
- Use headings.
- Use bullet points.
- Use code blocks when necessary.
- Be detailed.
- Be beginner friendly.

User Input:

{question}
"""

    try:

        response = requests.post(
            OLLAMA_URL,
            json={
                "model": MODEL_NAME,
                "prompt": prompt,
                "stream": False,
                "options": {
                    "temperature": 0.2,
                    "top_p": 0.8,
                    "num_predict": 800
                }
            },
            timeout=120
        )

        result = response.json()

        print("\n===== OLLAMA RESPONSE =====")
        print(result)
        print("===========================\n")

        answer = result.get("response")

        if not answer:
            answer = str(result)

        return jsonify({
            "answer": answer
        })

    except Exception as e:

        print("\n===== ERROR =====")
        print(str(e))
        print("=================\n")

        return jsonify({
            "answer": f"❌ Error: {str(e)}"
        })


if __name__ == "__main__":
    app.run(debug=True)