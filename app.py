from flask import Flask, jsonify, request, render_template
from stack import Stack

app = Flask(__name__)
stack = Stack()


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/push", methods=["POST"])
def push():
    data = request.get_json()
    value = data.get("value", "")
    stack.push(value)
    return jsonify({
        "success": True,
        "size": stack.size(),
        "top": stack.peek()
    })


@app.route("/pop", methods=["POST"])
def pop():
    try:
        value = stack.pop()
        return jsonify({
            "success": True,
            "value": value,
            "size": stack.size(),
            "top": stack.peek()
        })
    except IndexError:
        return jsonify({
            "success": False,
            "error": "Стек пуст"
        }), 400


@app.route("/peek", methods=["GET"])
def peek():
    return jsonify({
        "success": True,
        "value": stack.peek()
    })


@app.route("/clear", methods=["POST"])
def clear():
    stack.clear()
    return jsonify({
        "success": True,
        "size": 0
    })


@app.route("/state", methods=["GET"])
def state():
    return jsonify({
        "items": stack.items,
        "size": stack.size(),
        "top": stack.peek()
    })


if __name__ == "__main__":
    app.run(debug=True)
