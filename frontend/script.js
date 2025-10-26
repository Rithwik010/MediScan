// Carousel Functionality
let currentSlide = 0;
const slides = document.querySelectorAll('.carousel-item');
const indicators = document.querySelectorAll('.indicator');

function showSlide(index) {
    slides.forEach((slide, i) => {
        slide.classList.remove('active');
        indicators[i].classList.remove('active');
    });
    
    if (index >= slides.length) {
        currentSlide = 0;
    } else if (index < 0) {
        currentSlide = slides.length - 1;
    } else {
        currentSlide = index;
    }
    
    slides[currentSlide].classList.add('active');
    indicators[currentSlide].classList.add('active');
}

function moveCarousel(direction) {
    showSlide(currentSlide + direction);
}

function goToSlide(index) {
    showSlide(index);
}

// Auto-advance carousel
setInterval(() => {
    moveCarousel(1);
}, 5000);

// Doctor Type Selection
let selectedDoctorType = null;
let personalDoctorMemory = [];
// Personal AI Doctor onboarding wizard state
let personalWizardActive = false;
let personalWizardStep = 0;
let personalProfileDraft = {};
let personalProfileReady = false;

// Global function for back to selection (backup method)
window.backToSelectionPage = function() {
    const chatSection = document.getElementById('chat-section');
    const doctorSection = document.getElementById('symptom-checker');
    
    if (chatSection) {
        chatSection.style.display = 'none';
    }
    if (doctorSection) {
        doctorSection.style.display = 'block';
        setTimeout(() => {
            doctorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }
    
    // Reset chat state
    selectedDoctorType = null;
    currentSessionId = null;
    personalWizardActive = false;
    personalWizardStep = 0;
    personalProfileDraft = {};
    
    console.log('Navigated back to doctor selection');
};

// Predefined questions for Personal AI Doctor (asked in sequence)
const personalQuestions = [
    { key: 'age', prompt: 'First, let me get to know you better. What is your age?', type: 'number' },
    { key: 'gender', prompt: 'What is your gender?', type: 'choice', options: ['male', 'female', 'other'] },
    { key: 'chiefComplaint', prompt: 'What brings you here today? What symptoms or health concerns are you experiencing?', type: 'text' },
    { key: 'symptomDuration', prompt: 'How long have you been experiencing these symptoms?', type: 'choice', options: ['less than 24 hours', '1-3 days', '4-7 days', 'more than a week', 'more than a month'] },
    { key: 'symptomSeverity', prompt: 'On a scale of 1-10, how severe are your symptoms? (1 = mild, 10 = severe)', type: 'number' },
    { key: 'additionalSymptoms', prompt: 'Are you experiencing any other symptoms? (e.g., fever, headache, fatigue)', type: 'text' },
    { key: 'previousTreatment', prompt: 'Have you tried any treatments or medications for this?', type: 'choice', options: ['no, nothing yet', 'over-the-counter medication', 'home remedies', 'prescription medication'] },
    { key: 'chronicConditions', prompt: 'Do you have any chronic health conditions? (Type conditions separated by commas, or "none")', type: 'text', quickOptions: ['none', 'diabetes', 'hypertension', 'asthma'] },
    { key: 'allergies', prompt: 'Do you have any known allergies? (medications, foods, etc.)', type: 'text', quickOptions: ['none', 'penicillin', 'peanuts'] },
    { key: 'currentMedications', prompt: 'Are you currently taking any medications?', type: 'text', quickOptions: ['none'] }
];

function startPersonalWizard() {
    personalWizardActive = true;
    personalWizardStep = 0;
    personalProfileDraft = {};
    personalProfileReady = false;
    renderPersonalQuestion();
}

function renderPersonalQuestion() {
    const q = personalQuestions[personalWizardStep];
    if (!q) return;
    const info = q.type === 'choice' ? 'Tap an option below or type your answer.' : 'Type your answer and press Enter.';
    addMessage(`<strong>${q.prompt}</strong><br><small style="color:#6b7280">${info}</small>`, false, true);
    
    // Show quick reply options if available
    if (q.type === 'choice' && q.options && q.options.length) {
        renderQuickReplies(q.options);
    } else if (q.quickOptions && q.quickOptions.length) {
        renderQuickReplies(q.quickOptions);
    }
}

function renderQuickReplies(options = []) {
    const wrapper = document.createElement('div');
    wrapper.className = 'quick-replies';
    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'quick-reply';
        btn.type = 'button';
        btn.textContent = opt;
        btn.addEventListener('click', () => handlePersonalAnswer(opt));
        wrapper.appendChild(btn);
    });
    const skip = document.createElement('button');
    skip.className = 'quick-reply secondary';
    skip.type = 'button';
    skip.textContent = 'Skip';
    skip.addEventListener('click', () => handlePersonalAnswer('skip'));
    wrapper.appendChild(skip);
    chatMessages.appendChild(wrapper);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function completePersonalWizard() {
    // Process collected data
    if (typeof personalProfileDraft.chronicConditions === 'string') {
        const cc = personalProfileDraft.chronicConditions.trim().toLowerCase();
        personalProfileDraft.chronicConditions = cc === 'none' || cc === '' ? [] : cc.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (typeof personalProfileDraft.allergies === 'string') {
        const al = personalProfileDraft.allergies.trim().toLowerCase();
        personalProfileDraft.allergies = al === 'none' || al === '' ? [] : al.split(',').map(s => s.trim()).filter(Boolean);
    }
    if (typeof personalProfileDraft.currentMedications === 'string') {
        const cm = personalProfileDraft.currentMedications.trim().toLowerCase();
        personalProfileDraft.currentMedications = cm === 'none' || cm === '' ? [] : cm.split(',').map(s => s.trim()).filter(Boolean);
    }
    
    personalProfileReady = true;
    personalWizardActive = false;
    
    addMessage('Thank you for providing that information. I now have a better understanding of your situation. Let me analyze your symptoms and provide personalized recommendations.', false);
    
    // Automatically send the collected information to get AI analysis
    setTimeout(() => {
        sendInitialAnalysis();
    }, 500);
}

async function sendInitialAnalysis() {
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'message bot-message loading-message';
    loadingMsg.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-user-md"></i>
        </div>
        <div class="message-content">
            <p>Analyzing your symptoms and medical history...</p>
        </div>
    `;
    chatMessages.appendChild(loadingMsg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    try {
        // Create a comprehensive message from the profile
        const analysisMessage = `I am experiencing ${personalProfileDraft.chiefComplaint}. The symptoms have been present for ${personalProfileDraft.symptomDuration}. Severity level: ${personalProfileDraft.symptomSeverity}/10. ${personalProfileDraft.additionalSymptoms ? 'Additional symptoms: ' + personalProfileDraft.additionalSymptoms : ''}`;
        
        const response = await sendMessageToAPI(analysisMessage, 'personal');
        loadingMsg.remove();
        
        const formatted = formatAIText(response);
        addMessage(formatted || response, false, true);
    } catch (error) {
        loadingMsg.remove();
        addMessage('I understand your concerns. Based on what you\'ve shared, I recommend monitoring your symptoms closely. If they worsen or you experience severe discomfort, please seek immediate medical attention. Feel free to ask me any questions or share updates about your condition.', false);
    }
}

function renderProfileSummaryCard() {
    const cc = Array.isArray(personalProfileDraft.chronicConditions) ? personalProfileDraft.chronicConditions : [];
    const activityLevel = personalProfileDraft.physicalActivity && personalProfileDraft.physicalActivity.level ? personalProfileDraft.physicalActivity.level : 'unknown';
    const card = document.createElement('div');
    card.className = 'profile-summary-card';
    card.innerHTML = `
        <div class="profile-summary-header">
            <i class="fas fa-id-card"></i>
            <h5>Profile Summary</h5>
        </div>
        <div class="profile-summary-grid">
            <div class="profile-summary-item"><span>Age</span><strong>${personalProfileDraft.age ?? '—'}</strong></div>
            <div class="profile-summary-item"><span>Gender</span><strong>${personalProfileDraft.gender ?? '—'}</strong></div>
            <div class="profile-summary-item"><span>Height</span><strong>${personalProfileDraft.heightCm ? `${personalProfileDraft.heightCm} cm` : '—'}</strong></div>
            <div class="profile-summary-item"><span>Weight</span><strong>${personalProfileDraft.weightKg ? `${personalProfileDraft.weightKg} kg` : '—'}</strong></div>
            <div class="profile-summary-item"><span>BMI</span><strong>${personalProfileDraft.bmi ? `${personalProfileDraft.bmi} (${personalProfileDraft.bmiCategory})` : '—'}</strong></div>
            <div class="profile-summary-item"><span>Smoking</span><strong>${personalProfileDraft.smokingIntensity ?? '—'}</strong></div>
            <div class="profile-summary-item"><span>Alcohol</span><strong>${personalProfileDraft.alcoholIntake ?? '—'}</strong></div>
            <div class="profile-summary-item"><span>Activity</span><strong>${activityLevel}</strong></div>
            <div class="profile-summary-item full"><span>Chronic Conditions</span><strong>${cc.length ? cc.join(', ') : 'None'}</strong></div>
        </div>
        <div class="profile-summary-actions">
            <button class="profile-btn confirm"><i class="fas fa-check"></i> Use this profile</button>
            <button class="profile-btn secondary restart"><i class="fas fa-redo"></i> Restart</button>
        </div>
    `;
    chatMessages.appendChild(card);
    chatMessages.scrollTop = chatMessages.scrollHeight;

    const confirmBtn = card.querySelector('.profile-btn.confirm');
    const restartBtn = card.querySelector('.profile-btn.restart');

    confirmBtn.addEventListener('click', () => {
        addMessage('Profile confirmed. You can now describe your symptoms for personalized analysis.', false);
        card.remove();
    });

    restartBtn.addEventListener('click', () => {
        personalWizardActive = false;
        personalWizardStep = 0;
        personalProfileDraft = {};
        personalProfileReady = false;
        card.remove();
        addMessage('Okay, let’s restart your quick profile questions.', false);
        startPersonalWizard();
    });
}

function handlePersonalAnswer(answer) {
    const q = personalQuestions[personalWizardStep];
    if (!q) return;
    document.querySelectorAll('.quick-replies').forEach(el => el.remove());
    if (answer !== 'skip') {
        addMessage(String(answer), true);
        if (q.type === 'number') {
            const num = parseFloat(answer);
            if (!isNaN(num)) personalProfileDraft[q.key] = num;
        } else if (q.type === 'choice') {
            personalProfileDraft[q.key] = answer;
        } else {
            personalProfileDraft[q.key] = answer;
        }
    }
    personalWizardStep += 1;
    if (personalWizardStep >= personalQuestions.length) {
        completePersonalWizard();
    } else {
        renderPersonalQuestion();
    }
}

function selectDoctorType(type) {
    selectedDoctorType = type;
    conversationSessionId = null; // Reset session for new conversation
    
    // Hide AI doctor selection section
    document.querySelector('.ai-doctor-section').style.display = 'none';
    
    // Show chat section
    const chatSection = document.getElementById('chat-section');
    chatSection.style.display = 'block';
    
    // Update chat title and doctor name
    const doctorTypeName = document.getElementById('doctorTypeName');
    const chatTitle = document.getElementById('chatTitle');
    const chatMessagesElement = document.getElementById('chatMessages');
    
    if (type === 'personal') {
        doctorTypeName.textContent = 'Personal AI Doctor';
        chatTitle.textContent = 'Chat with Personal AI Doctor';
        
        // Clear messages and show conversational greeting
        chatMessagesElement.innerHTML = `
            <div class="message bot-message">
                <div class="message-avatar">
                    <i class="fas fa-user-md"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your Personal AI Doctor. I'll ask you a few important questions to understand your health situation better and provide personalized recommendations.</p>
                    <p>This will only take a couple of minutes. Let's get started!</p>
                </div>
            </div>
        `;
        // Start the guided questionnaire
        startPersonalWizard();
    } else {
        doctorTypeName.textContent = 'General AI Doctor';
        chatTitle.textContent = 'Chat with General AI Doctor';
        
        // Clear messages and show general greeting
        chatMessagesElement.innerHTML = `
            <div class="message bot-message">
                <div class="message-avatar">
                    <i class="fas fa-stethoscope"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your General AI Doctor. I provide general health advice and can help identify potential health concerns. How can I assist you today?</p>
                </div>
            </div>
        `;
    }
    
    // Scroll to chat section
    chatSection.scrollIntoView({ behavior: 'smooth' });
}

// Explicit listeners for doctor selection buttons to ensure clicks always work
const personalDoctorBtn = document.querySelector('.select-doctor-btn.personal-btn');
if (personalDoctorBtn) {
    personalDoctorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectDoctorType('personal');
    });
}

const generalDoctorBtn = document.querySelector('.select-doctor-btn.general-btn');
if (generalDoctorBtn) {
    generalDoctorBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        selectDoctorType('general');
    });
}

// Mobile Navigation Toggle
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

hamburger.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Close mobile menu when clicking on a link
document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Chatbot Functionality
const chatMessages = document.getElementById('chatMessages');
const chatInput = document.getElementById('chatInput');
const sendMessage = document.getElementById('sendMessage');
const clearChat = document.getElementById('clearChat');
const floatingChatBtn = document.getElementById('floatingChatBtn');
const loadingOverlay = document.getElementById('loadingOverlay');

// Sample disease database for chatbot responses
const diseaseDatabase = [
    {
        name: "Common Cold",
        keywords: ["cold", "runny nose", "sneezing", "cough", "sore throat", "congestion"],
        description: "A viral infection of your nose and throat. It's usually harmless and symptoms typically resolve within a week.",
        severity: "mild",
        remedies: [
            "Get plenty of rest",
            "Stay hydrated with water, warm liquids, and soup",
            "Use a humidifier",
            "Gargle with warm salt water",
            "Take over-the-counter pain relievers if needed"
        ]
    },
    {
        name: "Influenza (Flu)",
        keywords: ["flu", "fever", "body aches", "fatigue", "chills", "headache"],
        description: "A contagious respiratory illness caused by influenza viruses. More severe than a common cold.",
        severity: "moderate",
        remedies: [
            "Rest and stay home",
            "Drink plenty of fluids",
            "Consider antiviral medications (consult doctor within 48 hours)",
            "Take fever reducers as needed"
        ]
    }
];

// Chatbot response templates
const chatbotResponses = {
    greetings: ["hello", "hi", "hey", "good morning", "good afternoon", "good evening"],
    symptoms: ["symptom", "feel", "experiencing", "have", "pain", "ache", "sick"],
    hospitals: ["hospital", "clinic", "doctor", "medical", "emergency", "near me"],
    thanks: ["thank", "thanks", "appreciate"],
};

function getBotResponse(message) {
    const lowerMessage = message.toLowerCase();
    
    // Store message in personal doctor memory if applicable
    if (selectedDoctorType === 'personal') {
        personalDoctorMemory.push({
            message: message,
            timestamp: new Date()
        });
    }
    
    // Check for greetings
    if (chatbotResponses.greetings.some(greeting => lowerMessage.includes(greeting))) {
        if (selectedDoctorType === 'personal') {
            return "Hello! As your Personal AI Doctor, I'm here to provide tailored health insights. I remember our conversations to better assist you. What health concerns would you like to discuss today?";
        } else {
            return "Hello! I'm your General AI Doctor. I provide general health advice without storing any data. How can I help you today?";
        }
    }
    
    // Check for symptom-related queries and provide disease-specific advice
    let foundDisease = null;
    diseaseDatabase.forEach(disease => {
        if (!foundDisease) {
            disease.keywords.forEach(keyword => {
                if (lowerMessage.includes(keyword.toLowerCase())) {
                    foundDisease = disease;
                }
            });
        }
    });
    
    if (foundDisease) {
        let response = `Based on your symptoms, you might be experiencing <strong>${foundDisease.name}</strong>.<br><br>`;
        response += `<strong>Description:</strong> ${foundDisease.description}<br><br>`;
        response += `<strong>Severity:</strong> ${foundDisease.severity.charAt(0).toUpperCase() + foundDisease.severity.slice(1)}<br><br>`;
        response += `<strong>Recommended actions:</strong><br>`;
        response += '<ul style="margin-left: 1.5rem; margin-top: 0.5rem;">';
        foundDisease.remedies.forEach(remedy => {
            response += `<li>${remedy}</li>`;
        });
        response += '</ul>';
        response += '<br><em style="color: #f59e0b;">⚠️ This is for informational purposes only. Please consult a healthcare professional for proper diagnosis.</em>';
        
        return response;
    }
    
    // Check for symptoms
    if (chatbotResponses.symptoms.some(word => lowerMessage.includes(word))) {
        return "I understand you're experiencing symptoms. Could you describe them in more detail? For example, mention any pain, fever, duration, or other discomfort you're feeling. This will help me provide better guidance.";
    }
    
    // Check for hospital queries
    if (chatbotResponses.hospitals.some(word => lowerMessage.includes(word))) {
        return "I can help you find nearby hospitals! Please scroll down to the 'Find Nearby Hospitals' section, or click <a href='#hospitals' style='color: var(--primary-color); font-weight: bold;'>here</a>. You can use your current location or enter a specific address to find medical facilities near you.";
    }
    
    // Check for thanks
    if (chatbotResponses.thanks.some(word => lowerMessage.includes(word))) {
        return "You're welcome! I'm always here to help. Feel free to ask me anything about your health concerns. Stay healthy! 😊";
    }
    
    // Default response
    return "I'm here to help! You can:<br>• Describe your symptoms for analysis<br>• Ask about specific health conditions<br>• Find nearby hospitals<br>• Get general health advice<br><br>What would you like to know?";
}

// API Configuration
const API_BASE_URL = 'http://localhost:3001/api';
let conversationSessionId = null;

// Function to send message to backend API
async function sendMessageToAPI(message, doctorType) {
    try {
        const payload = {
            message: message,
            doctorType: doctorType,
            sessionId: conversationSessionId
        };
        if (doctorType === 'personal' && personalProfileReady) {
            payload.profile = {
                age: personalProfileDraft.age,
                gender: personalProfileDraft.gender,
                chiefComplaint: personalProfileDraft.chiefComplaint,
                symptomDuration: personalProfileDraft.symptomDuration,
                symptomSeverity: personalProfileDraft.symptomSeverity,
                additionalSymptoms: personalProfileDraft.additionalSymptoms,
                previousTreatment: personalProfileDraft.previousTreatment,
                chronicConditions: personalProfileDraft.chronicConditions || [],
                allergies: personalProfileDraft.allergies || [],
                currentMedications: personalProfileDraft.currentMedications || [],
                bmi: personalProfileDraft.bmi,
                bmiCategory: personalProfileDraft.bmiCategory,
                smokingIntensity: personalProfileDraft.smokingIntensity,
                alcoholIntake: personalProfileDraft.alcoholIntake,
                physicalActivity: personalProfileDraft.physicalActivity || { level: 'unknown' }
            };
        }

        const response = await fetch(`${API_BASE_URL}/chat/message`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();
        
        if (data.success) {
            // Store session ID for conversation continuity
            if (data.data.sessionId) {
                conversationSessionId = data.data.sessionId;
            }
            // Backend returns `response` text
            return data.data.response;
        } else {
            console.error('API Error:', data.message);
            return getBotResponse(message); // Fallback to static responses
        }
    } catch (error) {
        console.error('Network Error:', error);
        return getBotResponse(message); // Fallback to static responses
    }
}

function formatAIText(text) {
    if (!text) return '';
    const lines = text.split('\n');
    let html = '';
    let inOl = false, inUl = false;
    const endLists = () => { if (inOl) { html += '</ol>'; inOl = false; } if (inUl) { html += '</ul>'; inUl = false; } };
    for (const raw of lines) {
        const line = raw.trim();
        if (!line) continue;
        if (/^\d+\.\s/.test(line)) {
            if (!inOl) { endLists(); html += '<ol class="ai-list">'; inOl = true; }
            let content = line.replace(/^\d+\.\s/, '');
            content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html += `<li>${content}</li>`;
        } else if (/^[•\-]\s/.test(line)) {
            if (!inUl) { endLists(); html += '<ul class="ai-list">'; inUl = true; }
            let content = line.replace(/^[•\-]\s/, '');
            content = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html += `<li>${content}</li>`;
        } else {
            endLists();
            let formatted = line;
            formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
            html += `<p>${formatted}</p>`;
        }
    }
    endLists();
    return html;
}

function addMessage(message, isUser = false, isHTML = false) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
    
    messageDiv.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-${isUser ? 'user' : (selectedDoctorType === 'personal' ? 'user-md' : 'stethoscope')}"></i>
        </div>
        <div class="message-content">${isHTML ? message : `<p>${message}</p>`}</div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

sendMessage.addEventListener('click', async () => {
    const message = chatInput.value.trim();
    
    if (!message) return;
    
    // Add user message
    addMessage(message, true);
    chatInput.value = '';
    
    // Show loading indicator
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'message bot-message loading-message';
    loadingMsg.innerHTML = `
        <div class="message-avatar">
            <i class="fas fa-${selectedDoctorType === 'personal' ? 'user-md' : 'stethoscope'}"></i>
        </div>
        <div class="message-content">
            <p>Analyzing your symptoms...</p>
        </div>
    `;
    chatMessages.appendChild(loadingMsg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    try {
        // If onboarding is active in personal mode, treat input as answer
        if (selectedDoctorType === 'personal' && personalWizardActive) {
            handlePersonalAnswer(message);
            loadingMsg.remove();
            return;
        }

        // Send message to backend API
        const response = await sendMessageToAPI(message, selectedDoctorType || 'general');
        
        // Remove loading message
        loadingMsg.remove();
        
        // Add bot response with rich formatting
        const formatted = formatAIText(response);
        addMessage(formatted || response, false, true);
        
        // Check if response indicates severe condition and offer hospital finder
        if (isSevereCondition(response)) {
            setTimeout(() => {
                showHospitalFinderSuggestion();
            }, 1000);
        }
    } catch (error) {
        // Remove loading message
        loadingMsg.remove();
        
        // Fallback to static response
        const fallbackResponse = getBotResponse(message);
        addMessage(fallbackResponse, false);
    }
});

// Allow sending message with Enter key
chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        sendMessage.click();
    }
});

clearChat.addEventListener('click', () => {
    // Reset session ID
    conversationSessionId = null;
    
    // Keep only the initial greeting message based on doctor type
    if (selectedDoctorType === 'personal') {
        chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-avatar">
                    <i class="fas fa-user-md"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your Personal AI Doctor. I'll ask you a few important questions to understand your health situation better and provide personalized recommendations.</p>
                    <p>This will only take a couple of minutes. Let's get started!</p>
                </div>
            </div>
        `;
        // Clear personal memory and restart questionnaire
        personalDoctorMemory = [];
        personalWizardActive = false;
        personalWizardStep = 0;
        personalProfileDraft = {};
        personalProfileReady = false;
        startPersonalWizard();
    } else if (selectedDoctorType === 'general') {
        chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-avatar">
                    <i class="fas fa-stethoscope"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your General AI Doctor. I provide general health advice and can help identify potential health concerns. How can I assist you today?</p>
                </div>
            </div>
        `;
    } else {
        chatMessages.innerHTML = `
            <div class="message bot-message">
                <div class="message-avatar">
                    <i class="fas fa-stethoscope"></i>
                </div>
                <div class="message-content">
                    <p>Hello! I'm your MediScan AI assistant. How can I help you today? You can ask me about symptoms, health conditions, or request nearby hospitals.</p>
                </div>
            </div>
        `;
    }
});

// Helper function to detect severe conditions from AI response
function isSevereCondition(responseText) {
    const severeKeywords = [
        'emergency', 'severe', 'critical', 'urgent', 'immediate medical attention',
        'call 911', 'emergency room', 'ER', 'chest pain', 'heart attack',
        'stroke', 'difficulty breathing', 'severe bleeding', 'unconscious',
        'serious', 'life-threatening', 'seek immediate care', 'moderate to severe',
        'high severity', 'requires urgent', 'see a doctor immediately'
    ];
    
    const lowerResponse = responseText.toLowerCase();
    return severeKeywords.some(keyword => lowerResponse.includes(keyword));
}

// Show hospital finder suggestion when condition is severe
function showHospitalFinderSuggestion() {
    const suggestionCard = document.createElement('div');
    suggestionCard.className = 'hospital-suggestion-card';
    suggestionCard.innerHTML = `
        <div style="display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem;">
            <i class="fas fa-hospital" style="font-size: 2rem; color: #ef4444;"></i>
            <div>
                <h4 style="margin: 0; color: #ef4444;">Your condition may require medical attention</h4>
                <p style="margin: 0.25rem 0 0 0; font-size: 0.9rem; color: #6b7280;">Would you like to find nearby hospitals?</p>
            </div>
        </div>
        <div style="display: flex; gap: 0.5rem; flex-wrap: wrap;">
            <button onclick="findNearbyHospitalsAuto()" class="hospital-btn primary">
                <i class="fas fa-map-marker-alt"></i> Find Hospitals Near Me
            </button>
            <button onclick="scrollToHospitalSection()" class="hospital-btn secondary">
                <i class="fas fa-search"></i> Manual Search
            </button>
            <button onclick="dismissHospitalSuggestion(this)" class="hospital-btn tertiary">
                <i class="fas fa-times"></i> Dismiss
            </button>
        </div>
    `;
    chatMessages.appendChild(suggestionCard);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Auto find hospitals using geolocation
async function findNearbyHospitalsAuto() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser. Please use manual search.');
        scrollToHospitalSection();
        return;
    }
    
    dismissHospitalSuggestion();
    
    addMessage('🔍 Finding hospitals near your location...', false);
    
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            await findHospitalsWithGoogleMaps(latitude, longitude);
        },
        (error) => {
            addMessage('Unable to get your location. Please try manual search below.', false);
            scrollToHospitalSection();
        }
    );
}

// Find hospitals using Google Maps Places API
async function findHospitalsWithGoogleMaps(lat, lng) {
    try {
        const location = new google.maps.LatLng(lat, lng);
        const map = new google.maps.Map(document.createElement('div'));
        
        const service = new google.maps.places.PlacesService(map);
        const request = {
            location: location,
            radius: 5000, // 5km radius
            type: 'hospital',
            keyword: 'hospital emergency medical center'
        };
        
        service.nearbySearch(request, (results, status) => {
            if (status === google.maps.places.PlacesServiceStatus.OK && results.length > 0) {
                displayGoogleMapsHospitals(results.slice(0, 5), lat, lng);
            } else {
                addMessage('No hospitals found nearby. Please try manual search.', false);
                scrollToHospitalSection();
            }
        });
    } catch (error) {
        console.error('Google Maps error:', error);
        addMessage('Error finding hospitals. Please try manual search.', false);
        scrollToHospitalSection();
    }
}

// Display hospitals from Google Maps in chat
function displayGoogleMapsHospitals(hospitals, userLat, userLng) {
    let hospitalHTML = '<div class="hospitals-list-card"><h4>🏥 Nearby Hospitals</h4>';
    
    hospitals.forEach((hospital, index) => {
        const rating = hospital.rating || 'N/A';
        const address = hospital.vicinity || 'Address not available';
        const isOpen = hospital.opening_hours?.open_now ? '🟢 Open Now' : '🔴 Closed';
        
        // Calculate distance
        const hospitalLat = hospital.geometry.location.lat();
        const hospitalLng = hospital.geometry.location.lng();
        const distance = calculateDistance(userLat, userLng, hospitalLat, hospitalLng);
        
        hospitalHTML += `
            <div class="hospital-item">
                <div class="hospital-header">
                    <strong>${index + 1}. ${hospital.name}</strong>
                    <span class="hospital-status">${isOpen}</span>
                </div>
                <p style="margin: 0.25rem 0; color: #6b7280; font-size: 0.9rem;">
                    <i class="fas fa-map-marker-alt"></i> ${address}
                </p>
                <p style="margin: 0.25rem 0; font-size: 0.9rem;">
                    <i class="fas fa-star" style="color: #fbbf24;"></i> ${rating} | 
                    <i class="fas fa-route"></i> ${distance}
                </p>
                <button onclick="getDirectionsToHospital(${hospitalLat}, ${hospitalLng}, '${hospital.name.replace(/'/g, "\\'")}')" 
                        class="directions-btn">
                    <i class="fas fa-directions"></i> Get Directions
                </button>
            </div>
        `;
    });
    
    hospitalHTML += '</div>';
    addMessage(hospitalHTML, false, true);
}

// Calculate distance between two points (Haversine formula)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of Earth in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    
    if (distance < 1) {
        return Math.round(distance * 1000) + ' m';
    }
    return distance.toFixed(1) + ' km';
}

// Get directions to hospital
function getDirectionsToHospital(lat, lng, hospitalName) {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=${encodeURIComponent(hospitalName)}`;
    window.open(url, '_blank');
}

// Scroll to hospital finder section
function scrollToHospitalSection() {
    document.getElementById('hospitals').scrollIntoView({ behavior: 'smooth' });
}

// Dismiss hospital suggestion
function dismissHospitalSuggestion(button) {
    const card = button ? button.closest('.hospital-suggestion-card') : document.querySelector('.hospital-suggestion-card');
    if (card) card.remove();
}

// Floating chat button - scroll to chatbot section
floatingChatBtn.addEventListener('click', () => {
    document.querySelector('.chatbot-section').scrollIntoView({ behavior: 'smooth' });
});

// Hospital Finder Functionality
const locationInput = document.getElementById('locationInput');
const currentLocationBtn = document.getElementById('currentLocationBtn');
const searchHospitalsBtn = document.getElementById('searchHospitalsBtn');
const hospitalResults = document.getElementById('hospitalResults');
const map = document.getElementById('map');

// Sample hospital data
const sampleHospitals = [
    {
        name: "City General Hospital",
        address: "123 Main Street, Medical District",
        phone: "+1 (555) 123-4567",
        distance: "0.5 miles",
        type: "General Hospital",
        rating: "4.5"
    },
    {
        name: "St. Mary's Medical Center",
        address: "456 Oak Avenue, Downtown",
        phone: "+1 (555) 234-5678",
        distance: "1.2 miles",
        type: "Medical Center",
        rating: "4.7"
    },
    {
        name: "Emergency Care Clinic",
        address: "789 Elm Street, West Side",
        phone: "+1 (555) 345-6789",
        distance: "1.8 miles",
        type: "Urgent Care",
        rating: "4.3"
    },
    {
        name: "Children's Hospital",
        address: "321 Park Road, North District",
        phone: "+1 (555) 456-7890",
        distance: "2.3 miles",
        type: "Specialized Hospital",
        rating: "4.9"
    }
];

function displayHospitals(hospitals, location) {
    hospitalResults.innerHTML = '';
    
    hospitals.forEach(hospital => {
        const hospitalCard = document.createElement('div');
        hospitalCard.className = 'hospital-card';
        hospitalCard.innerHTML = `
            <h4><i class="fas fa-hospital"></i> ${hospital.name}</h4>
            <p style="color: #6b7280; margin-bottom: 0.5rem;">${hospital.type}</p>
            <div class="hospital-info">
                <div class="hospital-info-item">
                    <i class="fas fa-map-marker-alt"></i>
                    <span>${hospital.address}</span>
                </div>
                <div class="hospital-info-item">
                    <i class="fas fa-phone"></i>
                    <span>${hospital.phone}</span>
                </div>
                <div class="hospital-info-item">
                    <i class="fas fa-route"></i>
                    <span>${hospital.distance} away</span>
                </div>
                <div class="hospital-info-item">
                    <i class="fas fa-star"></i>
                    <span>${hospital.rating} / 5.0</span>
                </div>
            </div>
            <button onclick="getDirections('${hospital.name}')" style="margin-top: 1rem; width: 100%;" class="primary-button">
                <i class="fas fa-directions"></i> Get Directions
            </button>
        `;
        hospitalResults.appendChild(hospitalCard);
    });
    
    // Update map placeholder
    map.innerHTML = `
        <div style="text-align: center; color: var(--text-color);">
            <i class="fas fa-map-marked-alt" style="font-size: 4rem; color: var(--primary-color); margin-bottom: 1rem;"></i>
            <h3>Map View</h3>
            <p>Showing ${hospitals.length} hospitals near ${location || 'your location'}</p>
            <p style="font-size: 0.9rem; color: #6b7280; margin-top: 1rem;">
                Integration with Google Maps API or similar service would display an interactive map here
            </p>
        </div>
    `;
}

function getDirections(hospitalName) {
    alert(`Opening directions to ${hospitalName}...\n\nIn a production environment, this would integrate with Google Maps or a similar navigation service.`);
}

currentLocationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        loadingOverlay.style.display = 'flex';
        loadingOverlay.querySelector('p').textContent = 'Getting your location...';
        
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                locationInput.value = `Current Location (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
                
                setTimeout(() => {
                    displayHospitals(sampleHospitals, 'your current location');
                    loadingOverlay.style.display = 'none';
                    loadingOverlay.querySelector('p').textContent = 'Analyzing symptoms...';
                }, 1000);
            },
            (error) => {
                loadingOverlay.style.display = 'none';
                loadingOverlay.querySelector('p').textContent = 'Analyzing symptoms...';
                alert('Unable to get your location. Please enter your location manually.');
            }
        );
    } else {
        alert('Geolocation is not supported by your browser. Please enter your location manually.');
    }
});

searchHospitalsBtn.addEventListener('click', () => {
    const location = locationInput.value.trim();
    
    if (!location) {
        alert('Please enter a location or use your current location.');
        return;
    }
    
    loadingOverlay.style.display = 'flex';
    loadingOverlay.querySelector('p').textContent = 'Searching for hospitals...';
    
    setTimeout(() => {
        displayHospitals(sampleHospitals, location);
        loadingOverlay.style.display = 'none';
        loadingOverlay.querySelector('p').textContent = 'Analyzing symptoms...';
        
        // Scroll to results
        hospitalResults.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 1500);
});

// Contact Form Handler
const contactForm = document.getElementById('contactForm');

contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    loadingOverlay.style.display = 'flex';
    loadingOverlay.querySelector('p').textContent = 'Sending message...';
    
    setTimeout(() => {
        loadingOverlay.style.display = 'none';
        loadingOverlay.querySelector('p').textContent = 'Analyzing symptoms...';
        alert('Thank you for your message! We will get back to you soon.');
        contactForm.reset();
    }, 1500);
});

// Smooth scroll for navigation links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Add animation on scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -100px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Observe all sections
document.querySelectorAll('section').forEach(section => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(20px)';
    section.style.transition = 'opacity 0.6s ease-out, transform 0.6s ease-out';
    observer.observe(section);
});

// Show/hide floating chat button on scroll
let lastScroll = 0;
window.addEventListener('scroll', () => {
    const currentScroll = window.pageYOffset;
    
    if (currentScroll > 300) {
        floatingChatBtn.style.display = 'block';
    } else {
        floatingChatBtn.style.display = 'none';
    }
    
    lastScroll = currentScroll;
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    console.log('MediScan initialized successfully!');
    
    // Setup back to selection button after DOM is ready
    const backToSelection = document.getElementById('backToSelection');
    if (backToSelection) {
        backToSelection.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            console.log('Back to selection button clicked');
            
            const chatSection = document.getElementById('chat-section');
            const doctorSection = document.getElementById('symptom-checker');
            
            console.log('Chat section:', chatSection);
            console.log('Doctor section:', doctorSection);
            
            if (chatSection) {
                chatSection.style.display = 'none';
                console.log('Chat section hidden');
            }
            if (doctorSection) {
                doctorSection.style.display = 'block';
                console.log('Doctor section shown');
                setTimeout(function() {
                    doctorSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    console.log('Scrolled to doctor section');
                }, 100);
            }
            
            // Reset chat state
            selectedDoctorType = null;
            currentSessionId = null;
            personalWizardActive = false;
            personalWizardStep = 0;
            personalProfileDraft = {};
            
            console.log('Chat state reset - navigated back to doctor selection');
        });
        console.log('Back to selection button initialized successfully');
    } else {
        console.error('Back to selection button NOT FOUND in DOM');
    }
});
