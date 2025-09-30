let scenes = [];
let currentScene = 0;
let is_video = false;

const loadingMessages = [
  "Creating a personalized story just for you...",
  "Writing the text with magical ink...",
  "The story-telling elves are learning the tale...",
  "Recruiting elves to draw the illustrations...",
  "Illustrations are coming to life...",
  "Adding the final touches of enchantment...",
  "Preparing the story for its grand unveiling...",
  "The pages are glowing with magic...",
  "The story is ready—open your eyes and prepare to dream!"
];


let messageIndex = 0;
let messageInterval;

async function generateStory() {
  is_video = false;
  animationStartTime = Date.now(); // reset the animation start time
  const titre = document.getElementById("titre");
  const generateButton = document.getElementById("generate-button");
  const loadingMessagesContainer = document.getElementById("loading-messages");
  const welcomeScreen = document.getElementById("welcome-screen");
  const storyScreen = document.getElementById("story-screen");
  document.getElementById("video-div").classList.add("hidden");

  // hide the title and button, show the loading messages
  titre.classList.add("hidden");
  generateButton.classList.add("hidden");
  loadingMessagesContainer.classList.remove("hidden");

  // show the first loading message
  displayAnimatedMessage(loadingMessages[messageIndex]);

  // change the loading message every 10 seconds
  messageInterval = setInterval(() => {
    messageIndex = (messageIndex + 1) % loadingMessages.length;
    displayAnimatedMessage(loadingMessages[messageIndex]);
  }, 10000);

  try {
    const storyResponse = await fetch("http://localhost:5000/initialize-story", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    if (!storyResponse.ok) {
      throw new Error(`Story API error: ${storyResponse.status} ${storyResponse.statusText}`);
    }

    const storyText = await storyResponse.json();
    scenes.push({ text: storyText.scene.text, image: storyText.scene.image });

    for (let i = 0; i < 4; i++) {
      const nextSceneResponse = await fetch("http://localhost:5000/generate-scene", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const nextScene = await nextSceneResponse.json();
      scenes.push({ text: nextScene.scene.text, image: nextScene.scene.image });
    }

    clearInterval(messageInterval);
    loadingMessagesContainer.classList.add("hidden");
    welcomeScreen.style.display = "none";
    storyScreen.classList.remove("hidden");

    displayScene(0);
  } catch (error) {
    console.error(error);
    clearInterval(messageInterval);
    loadingMessagesContainer.classList.add("hidden");
    generateButton.classList.remove("hidden");
  }
}

let animationStartTime = Date.now(); // download the current time when the animation starts
const totalAnimationTime = 90000; // 90 secondes (1 min 30)

function displayAnimatedMessage(message) {
  const dynamicText = document.querySelector(".dynamic-text");
  dynamicText.innerHTML = ""; // erase the previous message

  // compute the elapsed time since the animation started to calculate the global progress ratio
  const elapsedTime = Date.now() - animationStartTime;
  const globalProgressRatio = Math.min(elapsedTime / totalAnimationTime, 1); // Ratio global (pass time on 90s)

  // compute the delay for each letter based on its index and the global time
  [...message].forEach((letter, i) => {
    const span = document.createElement("span");
    span.textContent = letter === " " ? "\u00A0" : letter; // replace spaces with non-breaking spaces
    span.className = "letter";

    // compute the delay for each letter
    const letterDelay = (i / message.length) * totalAnimationTime; // delay for each letter
    const adjustedDelay = Math.max(letterDelay - elapsedTime, 0); // adjust the delay based on the elapsed time

    span.style.setProperty("--i", i); // define the index of the letter
    span.style.animationDelay = `${adjustedDelay / 1000}s`; // convert the delay to seconds and set it as the animation delay

    dynamicText.appendChild(span);
  });
}



function displayScene(sceneIndex) {
  const scene = scenes[sceneIndex];
  document.getElementById("title").innerText = `Scène ${sceneIndex + 1}`;
  document.getElementById("description").innerText = scene.text;
  if (!is_video) {
  document.getElementById("image").src = scene.image;  
  } else {
    document.getElementById("video").src = scene.image;
  }
}

function nextScene() {
  if (currentScene < scenes.length - 1) {
    currentScene++;
    displayScene(currentScene);
  } else {
    alert("C'est la dernière scène !");
  }
}

function previousScene() {
  if (currentScene > 0) {
    currentScene--;
    displayScene(currentScene);
  } else {
    alert("C'est la première scène !");
  }
}

function returnHome() {
  document.getElementById("welcome-screen").style.display = "flex";
  document.getElementById("story-screen").classList.add("hidden");
  scenes = [];
  currentScene = 0;
  document.getElementById("title").classList.remove("hidden");
  document.getElementById("generate-button").classList.remove("hidden");
  document.getElementById("loading-gif");
}

function showStoryScreen() {
  audio.muted = true;
  document.getElementById("welcome-screen").style.display = "none";
  document.getElementById("story-screen").classList.remove("hidden");
  document.getElementById("tts-button").addEventListener("click", () => {
    const text = document.getElementById("description").innerText;
    readTextWithTTS(text);
  });
}

// Gestion de la musique
const audio = document.getElementById("background-music");
const muteButton = document.getElementById("mute-button");
const volumeSlider = document.getElementById("volume-slider");

addEventListener("click", () => {
  audio.play();
});

// Fonction pour activer/désactiver le son
function toggleMute() {
  audio.muted = !audio.muted;
  muteButton.textContent = audio.muted ? "🔇" : "🔊";
  if (!audio.muted) {
    audio.volume = volumeSlider.value;
    muteButton.textContent = "🔊";
  }
}

// Fonction pour changer le volume
function changeVolume(value) {
  audio.volume = value;
}

// Initialisation du volume par défaut
audio.volume = 0.15; // Volume par défaut à 50%
volumeSlider.value = 0.15;


/* bouton interogation */
function toggleHelpSearch() {
  const searchContainer = document.getElementById("help-search-container");
  searchContainer.classList.toggle("hidden");
}

function searchHelp(event) {
  if (event.key === "Enter") {
    const query = event.target.value.toLowerCase().trim();
    if (query === "doctor deriche") {
      openPredefinedStory();
    } else {
      alert("Aucune correspondance trouvée.");
    }
  }
}

function openPredefinedStory() {
  const welcomeScreen = document.getElementById("welcome-screen");
  const storyScreen = document.getElementById("story-screen");
  const image = document.getElementById("image");
  const video = document.getElementById("video-div");

  document.getElementById("image-div").classList.add("hidden");
  image.classList.add("hidden");
  video.classList.remove("hidden");

  // Masquer l'écran de bienvenue et afficher l'écran des histoires
  welcomeScreen.style.display = "none";
  storyScreen.classList.remove("hidden");

  // Définir une histoire prédéfinie
  const predefinedScenes = [
    { text: "Professor M. Deriche welcomed his young students into his bright, sunlit classroom. The walls were lined with inventions, each more fascinating than the last. A robotic bird chirped in the corner while a holographic tree shimmered nearby. “Today,” he said with a twinkle in his eye, “we’ll discover how to connect with the world in new ways.” He opened a box to reveal shiny golden glasses. “These glasses will help you see what truly matters—emotions, dreams, and kindness.” The children gasped, their imaginations already soaring. “Can we try them, Professor?” “Patience,” he said, smiling. “First, let’s learn their magic.”", image: "vids/vidu-1.mp4" },
    { text: "Each child was handed a pair of golden glasses. As they put them on, the classroom transformed! The chalkboard turned into a galaxy of stars, and the students could see colorful threads connecting them to one another. “Whoa!” exclaimed Yasmina. “These glasses show how we’re all connected!” Professor Deriche nodded. “Human connection is powerful. These threads are made of kindness, trust, and love.” Ahmed noticed a dull thread on his glasses. “Why is this one gray?” “It’s a thread waiting to be strengthened,” the professor said. “Let’s find ways to brighten it!”", image: "vids/vidu-2.mp4" },
    { text: "M. Deriche led the children outside, where the golden glasses revealed wonders. Flowers glowed with laughter, and animals had trails of shimmering light. A boy named Sami pointed to an old man sitting alone on a bench. His thread was dim and fragile. “Can we help him?” “Yes,” said Professor Deriche. “Sometimes, just saying hello can brighten someone’s day.” The children approached the man with warm smiles and shared stories. Slowly, his thread glowed gold, matching theirs. “You see,” M. Deriche said softly, “kindness is the strongest connection of all.”", image: "vids/vidu-3.mp4" },
    { text: "As the sun began to set, the glasses revealed something new: a dark cloud hovering above the city. The children gasped. “What is that?” asked Yasmina. “A shadow of sadness,” the professor explained. “Many people feel lonely and disconnected. But we can help.” The children formed a circle, holding hands. They focused on their brightest threads, sending warmth into the cloud. Slowly, the darkness lifted, revealing the city bathed in golden light. “You did it!” exclaimed M. Deriche. “Together, you’ve shown the power of compassion.”", image: "vids/vidu-4.mp4" },
    { text: "Back in the classroom, Professor Deriche placed the glasses back in their box. “You don’t need these anymore,” he said. “But why?” asked Sami. “Because the real magic is already in you,” M. Deriche said. “You’ve learned to see with your hearts.” The children hugged him, promising to share kindness wherever they went. As they left, M. Deriche looked out the window, his heart full. The threads they had brightened stretched far beyond the horizon, weaving a tapestry of light that would shine forever. And so, the world became a little kinder, one glowing thread at a time.", image: "vids/vidu-5.mp4" }
  ];

  is_video = true;

  scenes = predefinedScenes; // Remplacez les scènes actuelles par celles-ci
  currentScene = 0;
  displayScene(currentScene);
}
