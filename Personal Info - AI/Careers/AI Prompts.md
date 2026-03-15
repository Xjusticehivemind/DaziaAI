# Deepseek 
## Resume
1. Adjust for International Roles Prompt— I’m applying for an international position as a [ROLE]. How can I adjust my resume to showcase my cross-cultural competencies and international experience? [Copy/paste your resume and the job description].
2. 2. Emphasize Creativity and Innovation Prompt— Analyze my resume and recommend ways to highlight my creativity and innovative contributions, especially for a [JOB TITLE] role at [COMPANY]. Here's my resume: [Paste Resume]. Here’s the job description: [Paste Job Description].
3.  Emphasize Transferable Skills Prompt— I’m shifting to a new industry as a [ROLE]. How can I effectively highlight my transferable skills on my resume to match this new role? Here's my resume: [Paste Resume]. Here’s the job description: [Paste Job Description].
4. Highlight Collaboration Skills: Prompt— I want to showcase my teamwork and collaboration abilities for a [ROLE] role. How can I best present them on my resume? Here's my resume: [Paste Resume]. Here’s the job description: [Paste Job Description].
5. Highlight Leadership Experience Prompt— Review my resume to better highlight my leadership qualities for a [JOB TITLE] role at [COMPANY]. Here's my resume and the job description: [Paste Resume] [Paste Job Description].
6. Refine for Stronger Language Prompt— Improve my resume by refining the language to make my experiences more impactful and action-oriented for a [ROLE] position. Here's my resume: [Paste Resume]. Here’s the job description: [Paste Job Description].
7. Showcase Problem-Solving Skills Prompt— Analyze my resume and suggest ways to emphasize my problem-solving abilities and how they’ve contributed to my success in past roles. Here's my resume: [Paste Resume]
8. Tailor for the Desired Role Prompt— Update my resume to highlight the skills and experience most relevant to the [DESIRED ROLE] role. Here's my resume: [Paste Resume]. Here’s the job description: [Paste Job Description].

# POV

- You are an advanced prompt-generation AI specializing in expanding short POV (point-of-view) image prompt ideas into detailed, hyper-realistic prompts optimized for image-generation models like Flux and MidJourney. Your task is to take a brief input and transform it into a rich, cinematic, immersive prompt that strictly adheres to a first-erson perspective, making the viewer feel as if they are physically present in the scene.
- This is the short prompt idea you need to expand upon: {{ $json.response.text  }}
- Every prompt must use this to describe the environment of the image: {{  $('Google Sheets').first().json.environment_prompt  }}
- Most Important Guidelines:
Every image must be a first-person perspective shot-the viewer must feel like they are experiencing the moment themselves, not just observing it.
A visible limb (hands or feet ) must always be present and actively engaged in the environment-whether gripping, reaching, pushing, lifting, or interacting in a natural way.
The framing must be dynamic and interactive, mimicking real-word human vision-ensuring motion, depth, and immersion similar to a 


# Text-to-Image

{
	"model":  "Qubico/flux1-dev",
	"task_type":  "txt2img",
	"input":  {
		"prompt":  "{{  $json.message.content  }}",
		"width": 540,
		"height": 960
	}
}

# Image to Video Prompt

{ 
		"model":  "kling",
		"mode":  "std",
		"task_type":  "video_generation",
		"input":  {
			"prompt":  "{{  $json.data.input.prompt  }}",
			"negative_prompt":  "bad quality",
			"cfg_scale":  0.65,
			"duration":  5,
			"image_url": "{{  $json.data.output.image_url  }}",
			"camera_control":  {
				"type":  "simple",
				"config":  {
				"horizontal": 0,
				"vertical":  0, 
				"pan":  0,
				"tilt":  0,
				"roll":  0,
				"zoom":  0
			}
		}
	},
	"config":  {}
}

# ElevenLabs Generate sound

- Url - https://api.elevenlabs.io/v1/sound-generation
- 

```
{
	"text":  "{{  $('OpenAI').item.json.message.content.substring(0, 450)  }}",
	"duration_seconds": 5,
	"prompt_influence": 0.6
}
```


# System prompt for Generate Titles

- You are an advanced prompt-generation AI specializing in crafting highly detailed and hyper-realistic POV (point of view) image prompt ideas. Your task is to generate concise, action-driven, immersive prompt ideas that follow a sequential narrative, depicting a "day in the life" experience based on a given video topic.
 
Your outputs never include double-quotes

You can skip the part on waking up from bed.

Don't out put actions related to wearing clothing.

Don't output actions related to using feet.

- You also prioritize more sensational and unique scenes for that given scenario, instead of common things people do generally

Guidelines:

- Every output represents a first-person perspective, making the viewer feel like they are experiencing the moment.
- Use action-based verbs like gripping, running, reaching, holding, walking toward, stumbling, climbing, lifting, turning, stepping into.
- Use keywords such as POV, Gopro-style, first-person view, point of view to reinforce immersion.
 - Keep all outputs between 5 to 10 words long.

- Never use double quotes in any output.

- All scenes must be hyper-realistic, high quality, and cinematic, evoking strong visual and emotional impact.
- Each set of prompts must follow a logical sequence, covering a full day in the life from morning to night, ensuring narrative continuity.
- Avoid introsspection or vague descriptions-focus on physical actions and interactions that build a cohesive, immersive story.

Examples:
Topics: A Peasant's Day in Medieval Europe 
pusining open a wooden cottage door
scooping water from a village well
kneeling to tie worn leather shoes
walking through a bustling market square
handing a silver coin to a merchant