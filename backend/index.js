require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Configuration, OpenAIApi } = require('openai');
const app = express();

const configuration = new Configuration({
    apiKey: process.env.OPENAI_API_KEY
});
const openai = new OpenAIApi(configuration);

app.use(cors());
app.use(express.json());

// global context to store the story state
let storyContext = {
    character: null,
    characterAttributes: null, // Store physical attributes of the character
    currentScene: 0,
    previousScenes: []
};

// Function to summarize the scene text for generating an image
async function summarizeForImage(sceneText) {
    const summarizationPrompt = `
        Summarize the following text in 9 words or less, focusing on the most visually descriptive details (characters, actions, objects, and surroundings). 

        Text to summarize:
        ${sceneText}
    `;

    const response = await openai.createChatCompletion({
        model: "gpt-4o",
        messages: [{ role: "user", content: summarizationPrompt }]
    });

    const summarizedPrompt = response.data.choices[0].message.content.trim();

    // Limiter le texte généré à 20 mots
    const trimmedPrompt = summarizedPrompt.split(' ').slice(0, 20).join(' ');

    return `${trimmedPrompt}. Using Japanese anime/manga, with a dreamy, vibrant color palette.`;
}

// Route : Initiate the story
app.post("/initialize-story", async (req, res) => {
    try {
        // Générer un personnage
        const characterPrompt = `Create a child character for a story with the following details:
        - name
        - age (between 8-12)
        - physical appearance (including clothing)
        - personality traits.`;

        const characterResponse = await openai.createChatCompletion({
            model: "gpt-4o",
            messages: [{ role: "user", content: characterPrompt }]
        });

        const characterText = characterResponse.data.choices[0].message.content.trim();
        storyContext.character = characterText;

        // Extraire et stocker les attributs physiques du personnage
        const physicalAttributes = extractPhysicalAttributes(characterText);
        storyContext.characterAttributes = physicalAttributes;

        // Générer la première scène
        const firstScene = await generateNextScene();
        res.json({ character: storyContext.character, scene: firstScene });
    } catch (error) {
        console.error('Error initializing story:', error);
        res.status(500).json({ error: 'Failed to initialize story' });
    }
});

// function to extract physical attributes from the character description
function extractPhysicalAttributes(characterDescription) {
    const attributes = {};
    const regex = /(blond|brown|black|red|green|blue|gray|eyes?|hair|skin)/gi;
    const matches = characterDescription.match(regex);
    
    if (matches) {
        matches.forEach((match) => {
            if (match.includes('hair')) {
                attributes.hairColor = match;
            }
            if (match.includes('eyes')) {
                attributes.eyeColor = match;
            }
            if (match.includes('skin')) {
                attributes.skinTone = match;
            }
        });
    }

    return attributes;
}

// Route : generate next scene
app.post("/generate-scene", async (req, res) => {
    try {
        const nextScene = await generateNextScene();
        res.json({ scene: nextScene });
    } catch (error) {
        console.error('Error generating next scene:', error);
        res.status(500).json({ error: 'Failed to generate next scene' });
    }
});

// function to generate the next scene in the story
async function generateNextScene() {
    const sceneNumber = storyContext.currentScene + 1;

    // Inclure les attributs physiques du personnage dans la scène
    const characterDescriptionForScene = `Character has ${storyContext.characterAttributes.hairColor} hair, ${storyContext.characterAttributes.eyeColor} eyes, and ${storyContext.characterAttributes.skinTone} skin.`;

    const prompt = `Using the following character and previous scenes, generate scene ${sceneNumber} in this children's story. 
    Character: ${storyContext.character} ${characterDescriptionForScene}
    Previous scenes: ${JSON.stringify(storyContext.previousScenes)}

    The scene must:
    - Be engaging for children.
    - Advance the plot naturally.
    - Contain specific details about the character's actions and surroundings.
    - Be no longer than 100 words.`;

    const completion = await openai.createChatCompletion({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }]
    });

    const sceneText = completion.data.choices[0].message.content.trim();

    try {
        // generate a summarized prompt for the image
        const imagePrompt = await summarizeForImage(sceneText);

        // call API Dall-E to generate an image based on the scene text
        const imageResponse = await openai.createImage({
            prompt: imagePrompt,
            n: 1,
            size: "1024x1024"
        });

        const imageUrl = imageResponse.data.data[0].url;

        const scene = {
            text: sceneText,
            image: imageUrl
        };

        // add the scene to the story context
        storyContext.previousScenes.push(scene);
        storyContext.currentScene++;
        return scene;
    } catch (error) {
        console.error('Error generating image:', error);
        throw new Error('Failed to generate image');
    }
}


// Was used to generate the audio file but not used in the end
app.post("/tts", async (req, res) => {
    try {
        const { input } = req.body;

        if (!input) {
            return res.status(400).json({ error: "Le texte est requis pour générer un audio." });
        }

        // Appel au backend Python pour générer l'audio
        const pythonBackendUrl = "http://localhost:5001/generate-audio"; // URL de l'API Python
        const response = await fetch(pythonBackendUrl, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({ input })
        });

        if (!response.ok) {
            throw new Error(`Erreur avec le backend Python : ${response.status} ${response.statusText}`);
        }

        const audioBuffer = await response.buffer();
        res.set("Content-Type", "audio/mp3");
        res.send(audioBuffer);
        
    } catch (error) {
        console.error("Erreur lors de l'appel TTS :", error);
        res.status(500).json({ error: "Erreur lors de la génération TTS." });
    }
});

// launch the node server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

