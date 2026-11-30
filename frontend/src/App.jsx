import { useState, useEffect, useRef } from "react";
import "./App.css";

function App() {
  const [language, setLanguage] = useState("en-IN");
  const [listening, setListening] = useState(false);

  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Vanakkam! Welcome to NammaVoice. Tell me about the civic problem you are facing.",
    },
  ]);

  const [input, setInput] = useState("");
  const [complaint, setComplaint] = useState(null);
  const [step, setStep] = useState("problem");
  const [status, setStatus] = useState("Ready to listen");

  const recognitionRef = useRef(null);
  const bottomRef = useRef(null);

  const isTamil = language === "ta-IN";

  // Scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // Stop speech and recognition when component is removed
  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  // Speak assistant responses
  function speak(text) {
    if (!("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);

    utterance.lang = language;
    utterance.rate = 0.9;

    window.speechSynthesis.speak(utterance);
  }

  // Assistant response
  function reply(text) {
    setMessages((previous) => [
      ...previous,
      {
        role: "assistant",
        text,
      },
    ]);

    speak(text);
  }

  // Citizen message
  function addUserMessage(text) {
    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        text,
      },
    ]);
  }

  // Start microphone
  function startListening() {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setStatus(
        "Speech recognition is not supported. Please use text input."
      );
      return;
    }

    if (listening) return;

    try {
      const recognition = new SpeechRecognition();

      recognition.lang = language;
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;

      recognition.onstart = () => {
        setListening(true);

        setStatus(
          isTamil
            ? "கேட்கிறது..."
            : "Listening to your voice..."
        );
      };

      // IMPORTANT:
      // Display the transcript first.
      // Do not automatically process potentially incorrect speech.
      recognition.onresult = (event) => {
        const transcript =
          event.results[0][0].transcript.trim();

        if (!transcript) {
          setStatus("No speech detected. Please try again.");
          return;
        }

        setInput(transcript);

        setStatus(
          "Speech captured. Review the transcript and press Send."
        );
      };

      recognition.onerror = (event) => {
        setListening(false);

        if (event.error === "not-allowed") {
          setStatus(
            "Microphone permission denied. Please allow microphone access."
          );
        } else if (event.error === "no-speech") {
          setStatus(
            "No speech detected. Please speak again."
          );
        } else if (event.error === "network") {
          setStatus(
            "Speech service unavailable. Please try again or type."
          );
        } else if (event.error === "aborted") {
          setStatus("Voice recognition stopped.");
        } else {
          setStatus(
            "Couldn't recognize your voice. Please try again."
          );
        }
      };

      recognition.onend = () => {
        setListening(false);
        recognitionRef.current = null;

        setStatus((previous) => {
          if (
            previous === "Listening to your voice..." ||
            previous === "கேட்கிறது..."
          ) {
            return "Ready to listen";
          }

          return previous;
        });
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (error) {
      console.error("Speech recognition error:", error);

      setListening(false);

      setStatus(
        "Unable to start microphone. Please try again."
      );
    }
  }

  // Normalize transcript for classification
  function normalizeText(text) {
    return text
      .toLowerCase()
      .replace(/[.,!?;:]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  // Identify civic complaint category.
  // Check drainage/waterlogging before water supply because both can mention water.
  function classifyProblem(text) {
    const value = normalizeText(text);

    const categories = [
      {
        name: "Garbage collection",
        keywords: [
          "garbage", "waste", "rubbish", "trash", "kuppai",
          "kuppayida", "kuppai edukala", "kuppai edukkala",
          "kuppai varala", "kuppai alla", "kupa",
          "குப்பை", "கழிவு",
        ],
      },
      {
        name: "Drainage / Waterlogging",
        keywords: [
          "rainwater", "rain water", "waterclogging", "waterlogging", "water logging",
          "water clogging", "water is clogged", "clogging", "flooding",
          "stagnant water", "standing water", "blocked drain",
          "drain", "sewage", "drainage", "sakkadai", "saakkadai",
          "mazhai thanni", "thanni nikkuthu", "தண்ணீர் தேங்க",
          "மழைநீர்", "மழை தண்ணீர்", "சாக்கடை", "வடிகால்",
        ],
      },
      {
        name: "Damaged road",
        keywords: [
          "pothole", "road damage", "damaged road", "broken road",
          "street damage", "road is damaged", "saalai", "salai",
          "road mosama", "ரோடு", "சாலை", "பள்ளம்",
        ],
      },
      {
        name: "Streetlight failure",
        keywords: [
          "streetlight", "street light", "lamp", "light not working",
          "light is not working", "vilakku", "விளக்கு", "தெருவிளக்கு",
        ],
      },
      {
        name: "Water supply",
        keywords: [
          "water supply", "drinking water", "no water", "no drinking water",
          "water shortage", "water not coming", "tap water",
          "pipeline water", "thanni varala", "thanneer", "குடிநீர்",
          "குடிநீர் வரவில்லை", "தண்ணீர் வரவில்லை",
        ],
      },
    ];

    for (const category of categories) {
      if (category.keywords.some((keyword) => value.includes(keyword))) {
        return category.name;
      }
    }

    // A generic mention of "water" alone is not enough to decide
    // whether the issue is water supply or waterlogging.
    return "General civic issue";
  }

  // Detect whether a reply is likely another problem description rather than a location.
  function looksLikeProblemDescription(text) {
    const value = normalizeText(text);

    const problemTerms = [
      "rainwater", "rain water", "waterclogging", "waterlogging", "water logging",
      "water clogging", "clogging", "stagnant water", "blocked drain",
      "garbage", "waste", "pothole", "sewage", "drainage",
      "water supply", "no water", "not working", "குப்பை",
      "kuppai", "kuppaigal", "mazhai thanni", "thanni nikkuthu",
      "sakkadai", "சாக்கடை", "மழைநீர்", "தண்ணீர் தேங்க",
    ];

    const conversationalStarts =
      /^(it is|it's|its|we are|we have|there is|there are|our problem|the problem|because|this is)\b/i;

    return (
      problemTerms.some((term) => value.includes(term)) ||
      conversationalStarts.test(value)
    );
  }

  // Accept natural confirmation phrases, not only the exact word "yes".
  function isPositive(text) {
    const value = normalizeText(text)
      .replace(/^please\s+|\s+please$/g, "")
      .trim();

    if (isNegative(value)) return false;

    // Common English, Tamil-script and spoken-Tanglish confirmations.
    return /^(yes|yeah|yep|yup|sure|confirm|confirmed|correct|ok|okay|go ahead|register|register complaint|register the complaint|raise complaint|raise a complaint|raise the complaint|submit|submit complaint|submit the complaint|do it|proceed|ஆம்|ஆமாம்|ஆமா|சரி|செய்யலாம்|பதிவு செய்|பதிவு செய்யுங்கள்|புகாரை பதிவு செய்|புகாரை பதிவு செய்யுங்கள்|pugaarai padivu seiyungal|pugaarai padhivu seiyungal|pogarai padivu seyengal|pogarai padhivu seyengal|pukaarai padivu seiyunga|pugaarai padivu pannunga|aama|aamam|ama|seri|sari|pannunga)$/i.test(
      value
    );
  }

  function isNegative(text) {
    const value = normalizeText(text);

    return /^(no|nope|cancel|cancel it|don't|do not|not now|wrong|illa|illai|vendam|வேண்டாம்|இல்லை|இல்ல|மாற்று)$/i.test(
      value
    );
  }

  // Validate duration without accepting unrelated words by substring accident.
  function isValidDuration(text) {
    const value = normalizeText(text);
    const compact = value.replace(/[\s-]/g, "");

    // English, Tamil-script and common speech-to-text spellings of Tamil numbers.
    const numberWords =
      "(?:one|two|three|four|five|six|seven|eight|nine|ten|oru|rendu|irandu|iranda|erandu|eranda|erenda|renda|hirandu|hiranda|hirendra|moon[u]?|moonu|moondru|naalu|naanku|nalu|anju|ainthu|aaru|ezhu|ettu|onpathu|pathu|ஒன்று|ஒரு|இரண்டு|மூன்று|நான்கு|ஐந்து|ஆறு|ஏழு|எட்டு|ஒன்பது|பத்து)";

    const units =
      "(?:days?|weeks?|months?|years?|நாள்|நாட்கள்|வாரம்|வாரங்கள்|மாதம்|மாதங்கள்|வருடம்|வருடங்கள்|naal(?:a|aga|ka)?|nal(?:a|aga)?|nala(?:ga)?|naatkal|vaaram(?:a)?|varam(?:a)?|maasam(?:a)?|maatham(?:a)?)";

    if (/^\d+\s*(days?|weeks?|months?|years?)?$/.test(value)) {
      return true;
    }

    // Accept "rendu naala", "eranda nalaga" and joined ASR output.
    const spacedPattern = new RegExp(
      `^${numberWords}(?:\\s+${units})?(?:\\s+${numberWords})?$`,
      "i"
    );
    const compactPattern = new RegExp(
      `^${numberWords}(?:${units})?(?:${numberWords})?$`,
      "i"
    );

    return spacedPattern.test(value) || compactPattern.test(compact);
  }

  // Main conversation flow
  async function processMessage(text) {
    const message = text.trim();

    if (!message) return;

    addUserMessage(message);
    setInput("");

    // STEP 1: Understand problem
    if (step === "problem") {
      const category = classifyProblem(message);

      if (category === "General civic issue") {
        reply(
          isTamil
            ? "பிரச்சினையின் வகையைத் தெளிவாகப் புரிந்துகொள்ள முடியவில்லை. குப்பை, சாலை, வடிகால், குடிநீர் அல்லது தெருவிளக்கு பிரச்சினையா என்பதைச் சொல்லுங்கள்."
            : "I couldn't identify the issue clearly. Is it about garbage, a damaged road, drainage or waterlogging, water supply, or a streetlight? Please describe the problem."
        );
        return;
      }

      setComplaint({
        category,
        description: message,
        location: "",
        duration: "",
      });

      setStep("location");

      if (isTamil) {
        reply(
          category === "General civic issue"
            ? "உங்கள் பிரச்சினையை முழுமையாகப் புரிந்துகொள்ள முடியவில்லை. தயவுசெய்து குப்பை, சாலை, தண்ணீர், வடிகால் அல்லது தெருவிளக்கு பிரச்சினையை விளக்குங்கள். உங்கள் பகுதி அல்லது தெருவின் பெயரையும் சொல்லுங்கள்."
            : `உங்கள் பிரச்சினை ${category} தொடர்பானது என்று கண்டறிந்துள்ளேன். உங்கள் பகுதி அல்லது தெருவின் பெயர் என்ன?`
        );
      } else {
        reply(
          category === "General civic issue"
            ? "I couldn't identify the complaint category clearly. Please describe whether it concerns garbage, roads, water, drainage or streetlights. Which area or street is affected?"
            : `I identified this as a ${category} complaint. Which area or street is affected?`
        );
      }

      return;
    }

    // STEP 2: Collect location
    if (step === "location") {
      // A confirmation phrase is not a location; ask for the area again.
      if (
        message.length < 2 ||
        isPositive(message) ||
        looksLikeProblemDescription(message)
      ) {
        reply(
          isTamil
            ? "பிரச்சினையைப் புரிந்துகொண்டேன். இப்போது பாதிக்கப்பட்ட பகுதி அல்லது தெருவின் பெயரை மட்டும் சொல்லுங்கள். உதாரணம்: கொடுங்கையூர்."
            : "I understand the problem. Now please tell me the affected area or street name only. For example: Kodungaiyur or Anna Nagar."
        );

        return;
      }

      setComplaint((previous) => ({
        ...previous,
        location: message,
      }));

      setStep("duration");

      reply(
        isTamil
          ? "இந்தப் பிரச்சினை எத்தனை நாட்களாக உள்ளது?"
          : "How long have you been facing this problem? For example, four days or two weeks."
      );

      return;
    }

    // STEP 3: Collect and validate duration
    if (step === "duration") {
      if (!isValidDuration(message)) {
        reply(
          isTamil
            ? "கால அளவை சரியாகப் புரிந்துகொள்ள முடியவில்லை. எத்தனை நாட்கள் அல்லது வாரங்களாக இந்தப் பிரச்சினை உள்ளது என்று மீண்டும் சொல்லுங்கள்."
            : "I couldn't understand the duration. Please tell me how many days or weeks this problem has continued. For example, four days."
        );

        return;
      }

      const updatedComplaint = {
        ...complaint,
        duration: message,
      };

      setComplaint(updatedComplaint);
      setStep("confirm");

      const confirmationMessage = isTamil
        ? `உங்கள் புகாரை உறுதிப்படுத்துங்கள். பிரச்சினை: ${updatedComplaint.category}. விவரம்: ${updatedComplaint.description}. இடம்: ${updatedComplaint.location}. கால அளவு: ${message}. இந்தப் புகாரைப் பதிவு செய்யலாமா? ஆம் அல்லது இல்லை என்று சொல்லுங்கள்.`
        : `Please review your complaint. Category: ${updatedComplaint.category}. Problem: ${updatedComplaint.description}. Location: ${updatedComplaint.location}. Duration: ${message}. Would you like me to register this complaint? You can say yes, register the complaint, or go ahead.`;

      reply(confirmationMessage);

      return;
    }

    // STEP 4: Confirm and register
    if (step === "confirm") {
      if (isPositive(message)) {
        try {
          setStatus("Registering your complaint...");

          const response = await fetch("/api/complaints", {
            method: "POST",

            headers: {
              "Content-Type": "application/json",
            },

            body: JSON.stringify(complaint),
          });

          if (!response.ok) {
            throw new Error(
              "Complaint registration failed"
            );
          }

          const data = await response.json();

          if (!data.complaint?.id) {
            throw new Error(
              "Invalid response from complaint server"
            );
          }

          const registeredComplaint = {
            ...complaint,
            id: data.complaint.id,
          };

          setComplaint(registeredComplaint);
          setStep("done");

          setStatus("Complaint registered successfully");

          reply(
            isTamil
              ? `உங்கள் புகார் வெற்றிகரமாகப் பதிவு செய்யப்பட்டது. உங்கள் புகார் எண் ${data.complaint.id}. இந்த எண்ணைப் பயன்படுத்தி புகாரின் நிலையைத் தெரிந்துகொள்ளலாம்.`
              : `Your complaint has been registered successfully. Your complaint ID is ${data.complaint.id}. You can use this ID to track your complaint.`
          );
        } catch (error) {
          console.error(
            "Registration error:",
            error
          );

          setStatus("Registration failed");

          reply(
            isTamil
              ? "உங்கள் புகாரைப் பதிவு செய்ய முடியவில்லை. தயவுசெய்து மீண்டும் முயற்சிக்கவும்."
              : "I couldn't register your complaint because the server is unavailable. Please try again."
          );
        }

        return;
      }

      if (isNegative(message)) {
        setComplaint(null);
        setStep("problem");

        reply(
          isTamil
            ? "பரவாயில்லை. மீண்டும் தொடங்கலாம். உங்கள் பிரச்சினையைச் சொல்லுங்கள்."
            : "No problem. Let's start again. Please describe your civic problem."
        );

        return;
      }

      reply(
        isTamil
          ? "தயவுசெய்து ஆம் அல்லது இல்லை என்று சொல்லுங்கள்."
          : "Please say yes to register the complaint or no to cancel."
      );
    }

    // STEP 5: Already registered
    if (step === "done") {
      reply(
        isTamil
          ? "உங்கள் முந்தைய புகார் பதிவு செய்யப்பட்டுள்ளது. புதிய புகாரைத் தொடங்க புதிய புகார் பொத்தானைப் பயன்படுத்துங்கள்."
          : "Your previous complaint has been registered. Use the New Complaint button to report another issue."
      );
    }
  }

  // Track complaint
  async function trackComplaint() {
    const id = window.prompt(
      "Enter your complaint ID:"
    );

    if (!id || !id.trim()) return;

    try {
      setStatus("Checking complaint status...");

      const response = await fetch(
        `/api/complaints/${encodeURIComponent(id.trim())}`
      );

      const data = await response.json();

      if (!response.ok) {
        reply(
          isTamil
            ? "இந்த புகார் எண்ணைக் கண்டுபிடிக்க முடியவில்லை."
            : "I couldn't find a complaint with that ID."
        );

        setStatus("Complaint not found");

        return;
      }

      const tracked = data.complaint;

      reply(
        isTamil
          ? `உங்கள் புகார் எண் ${id}. தற்போதைய நிலை: ${tracked.status}. பிரச்சினை: ${tracked.category}. இடம்: ${tracked.location}.`
          : `Your complaint ${id} is currently ${tracked.status}. Category: ${tracked.category}. Location: ${tracked.location}.`
      );

      setStatus("Complaint status retrieved");
    } catch (error) {
      console.error("Tracking error:", error);

      setStatus("Unable to retrieve complaint");

      reply(
        isTamil
          ? "புகார் சேவையுடன் இணைக்க முடியவில்லை."
          : "Unable to connect to the complaint service."
      );
    }
  }

  // Start a fresh complaint
  function startNewComplaint() {
    window.speechSynthesis?.cancel();

    recognitionRef.current?.abort();

    setListening(false);
    setComplaint(null);
    setStep("problem");
    setInput("");
    setStatus("Ready to listen");

    setMessages([
      {
        role: "assistant",

        text: isTamil
          ? "வணக்கம்! உங்கள் பகுதியில் உள்ள பிரச்சினையைப் பற்றி சொல்லுங்கள்."
          : "Vanakkam! Welcome to NammaVoice. Tell me about the civic problem you are facing.",
      },
    ]);
  }

  return (
    <div className="app">

      {/* Navigation */}
      <header className="navbar">
        <div className="brand">
          <div className="brand-icon">N</div>

          <div>
            <h2>NammaVoice</h2>
            <span>YOUR VOICE. YOUR CITY.</span>
          </div>
        </div>

        <select
          value={language}
          onChange={(event) => {
            setLanguage(event.target.value);

            setStatus("Language changed");
          }}
          className="language-select"
          disabled={listening}
          aria-label="Choose language"
        >
          <option value="en-IN">English</option>
          <option value="ta-IN">தமிழ்</option>
        </select>
      </header>

      <main className="main">

        {/* Hero */}
        <section className="hero">
          <div className="eyebrow">
            ✦ VOICE-POWERED CIVIC SERVICES
          </div>

          <h1>
            Your city.
            <br />
            <span>Your voice.</span>
          </h1>

          <p>
            Report civic problems naturally in your language.
            No complicated forms. Just speak, and we'll help.
          </p>
        </section>

        {/* Chat interface */}
        <section className="chat-card">

          <div className="chat-header">
            <div className="assistant-avatar">N</div>

            <div>
              <strong>NammaVoice Assistant</strong>

              <span>
                <i className="online-dot" />
                Online · Ready to help
              </span>
            </div>

            <span className="secure-tag">
              ● DEMO
            </span>
          </div>

          {/* Conversation messages */}
          <div className="messages">

            {messages.map((message, index) => (
              <div
                key={index}
                className={`message-row ${message.role}`}
              >
                {message.role === "assistant" && (
                  <div className="small-avatar">
                    N
                  </div>
                )}

                <div className="message-bubble">
                  {message.text}
                </div>
              </div>
            ))}

            {/* Registration success */}
            {complaint && step === "done" && (
              <div className="success-card">

                <div className="success-icon">
                  ✓
                </div>

                <h3>Complaint registered!</h3>

                <p>
                  Your voice has been converted into a civic report.
                </p>

                <strong>
                  {complaint.id}
                </strong>

                <span>
                  COMPLAINT REFERENCE ID
                </span>

                <button onClick={trackComplaint}>
                  Track complaint →
                </button>

                <button
                  className="new-complaint-button"
                  onClick={startNewComplaint}
                >
                  + New complaint
                </button>

              </div>
            )}

            <div ref={bottomRef} />

          </div>

          {/* Voice interaction */}
          <div className="voice-area">

            <p className="voice-status">
              {status}
            </p>

            <button
              className={`mic-button ${
                listening ? "listening" : ""
              }`}
              onClick={startListening}
              disabled={listening}
              aria-label="Start voice input"
            >
              {listening ? "●" : "🎙"}
            </button>

            <p className="mic-caption">
              {listening
                ? "Listening to your voice..."
                : "TAP TO SPEAK"}
            </p>

            {/* Transcript and text input */}
            <div className="input-row">

              <input
                value={input}
                onChange={(event) =>
                  setInput(event.target.value)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    processMessage(input);
                  }
                }}
                placeholder="Review or type your message..."
                aria-label="Review or type your message"
              />

              <button
                onClick={() => processMessage(input)}
                disabled={!input.trim() || listening}
              >
                Send
              </button>

            </div>

            <p className="transcript-hint">
              Review the recognized speech before sending.
            </p>

            <button
              className="track-link"
              onClick={trackComplaint}
            >
              Track an existing complaint →
            </button>

          </div>
        </section>

        {/* Complaint categories */}
        <section className="categories">

          <h3>What can you report?</h3>

          <div className="category-grid">
            {[
              ["🗑️", "Garbage collection"],
              ["🛣️", "Damaged roads"],
              ["💧", "Water supply"],
              ["💡", "Streetlights"],
              ["🌧️", "Drainage / Waterlogging"],
            ].map(([icon, name]) => (
              <div className="category" key={name}>
                <span>{icon}</span>
                {name}
              </div>
            ))}
          </div>

        </section>

      </main>

      {/* Footer */}
      <footer>
        <p>
          NammaVoice · Making civic services accessible through conversation.
        </p>

        <span>
          PROTOTYPE · DEMONSTRATION DATA
        </span>
      </footer>

    </div>
  );
}

export default App;