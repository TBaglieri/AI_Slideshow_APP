import json
import time
import uuid
import requests
from pathlib import Path

COMFY_URL = "http://127.0.0.1:8188"
WORKFLOW_PATH = Path("workflows/AI_Slideshow_Default.json")
OUTPUT_DIR = Path("outputs/images")

NEGATIVE_PROMPT = """
anime, cartoon, illustration, drawing, painting, watermark, logo, text,
blurry, low quality, distorted hands, bad anatomy, extra fingers
"""


def load_workflow():
    with open(WORKFLOW_PATH, "r") as f:
        return json.load(f)


def set_prompt_text(workflow, image_prompt):
    clip_nodes = []

    for node_id, node in workflow.items():
        if node.get("class_type") == "CLIPTextEncode":
            clip_nodes.append((node_id, node))

    if len(clip_nodes) < 2:
        raise Exception("Could not find two CLIPTextEncode nodes in workflow.")

    positive_node = clip_nodes[0][1]
    negative_node = clip_nodes[1][1]

    positive_node["inputs"]["text"] = image_prompt
    negative_node["inputs"]["text"] = NEGATIVE_PROMPT


def set_image_settings(workflow):
    for node_id, node in workflow.items():
        class_type = node.get("class_type")

        if class_type == "EmptyLatentImage":
            node["inputs"]["width"] = 1024
            node["inputs"]["height"] = 1792
            node["inputs"]["batch_size"] = 1

        if class_type == "KSampler":
            node["inputs"]["steps"] = 20
            node["inputs"]["cfg"] = 6
            node["inputs"]["sampler_name"] = "euler"

        if class_type == "SaveImage":
            node["inputs"]["filename_prefix"] = "slideshow_ai"


def queue_prompt(workflow):
    client_id = str(uuid.uuid4())

    response = requests.post(
        f"{COMFY_URL}/prompt",
        json={
            "prompt": workflow,
            "client_id": client_id,
        },
    )

    response.raise_for_status()
    return response.json()["prompt_id"]


def get_history(prompt_id):
    response = requests.get(f"{COMFY_URL}/history/{prompt_id}")
    response.raise_for_status()
    return response.json()


def wait_for_image(prompt_id):
    for _ in range(120):
        history = get_history(prompt_id)

        if prompt_id in history:
            outputs = history[prompt_id]["outputs"]

            for node_id, output in outputs.items():
                if "images" in output:
                    image_info = output["images"][0]
                    return image_info

        time.sleep(1)

    raise Exception("Timed out waiting for ComfyUI image.")


def download_image(image_info, output_filename):
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    params = {
        "filename": image_info["filename"],
        "subfolder": image_info["subfolder"],
        "type": image_info["type"],
    }

    response = requests.get(f"{COMFY_URL}/view", params=params)
    response.raise_for_status()

    output_path = OUTPUT_DIR / output_filename

    with open(output_path, "wb") as f:
        f.write(response.content)

    return output_path


def generate_comfy_image(image_prompt, output_filename):
    workflow = load_workflow()

    set_prompt_text(workflow, image_prompt)
    set_image_settings(workflow)

    prompt_id = queue_prompt(workflow)
    image_info = wait_for_image(prompt_id)
    output_path = download_image(image_info, output_filename)

    return output_path