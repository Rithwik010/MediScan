const { GoogleGenerativeAI } = require('@google/generative-ai');
const axios = require('axios');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// NLP Service configuration
// Default to 5001 (lightweight service) to avoid conflicts with common macOS services on 5000
const NLP_SERVICE_URL = process.env.NLP_SERVICE_URL || 'http://localhost:5001';

// Disease database for symptom matching
const diseaseDatabase = [
  {
    name: "Common Cold",
    keywords: ["cold", "runny nose", "sneezing", "cough", "sore throat", "congestion", "stuffy nose"],
    description: "A viral infection of your nose and throat.",
    severity: "mild",
    remedies: [
      "Get plenty of rest",
      "Stay hydrated - drink lots of water and warm fluids",
      "Use a humidifier to ease congestion",
      "Gargle with warm salt water for sore throat",
      "Use over-the-counter decongestants if needed"
    ]
  },
  {
    name: "Influenza (Flu)",
    keywords: ["flu", "fever", "body aches", "fatigue", "chills", "headache", "high temperature"],
    description: "A contagious respiratory illness caused by influenza viruses.",
    severity: "moderate",
    remedies: [
      "Rest and stay home to avoid spreading",
      "Drink plenty of fluids",
      "Consider antiviral medications (consult doctor)",
      "Take fever reducers like acetaminophen",
      "Monitor symptoms closely"
    ]
  },
  {
    name: "Migraine",
    keywords: ["severe headache", "migraine", "nausea", "light sensitivity", "photophobia", "throbbing pain"],
    description: "Intense, debilitating headaches often with nausea and light sensitivity.",
    severity: "moderate",
    remedies: [
      "Rest in a quiet, dark room",
      "Apply cold compress to forehead",
      "Stay hydrated",
      "Avoid triggers (bright lights, loud sounds)",
      "Consult a doctor for prescription medications"
    ]
  },
  {
    name: "Gastroenteritis (Stomach Flu)",
    keywords: ["stomach flu", "diarrhea", "vomiting", "nausea", "stomach pain", "cramps", "upset stomach"],
    description: "Inflammation of the stomach and intestines, usually caused by a viral infection.",
    severity: "moderate",
    remedies: [
      "Stay hydrated with water and electrolyte solutions",
      "Rest your stomach - eat bland foods (BRAT diet)",
      "Avoid dairy, caffeine, and fatty foods",
      "Rest as much as possible",
      "Seek medical attention if symptoms persist beyond 48 hours"
    ]
  },
  {
    name: "Allergies",
    keywords: ["allergies", "sneezing", "itchy eyes", "watery eyes", "runny nose", "congestion", "allergic"],
    description: "Immune system reaction to substances that are usually harmless.",
    severity: "mild",
    remedies: [
      "Avoid known allergens",
      "Use antihistamines for symptom relief",
      "Keep windows closed during high pollen seasons",
      "Use air purifiers indoors",
      "Consider allergy shots for long-term relief"
    ]
  },
  {
    name: "Anxiety",
    keywords: ["anxiety", "panic", "worry", "nervous", "stress", "heart racing", "anxious", "restless"],
    description: "Feelings of worry, nervousness, or fear that affect daily activities.",
    severity: "moderate",
    remedies: [
      "Practice deep breathing exercises",
      "Try meditation or mindfulness",
      "Regular physical exercise",
      "Maintain a healthy sleep schedule",
      "Talk to a mental health professional"
    ]
  },
  {
    name: "Asthma",
    keywords: ["asthma", "wheezing", "shortness of breath", "difficulty breathing", "chest tightness"],
    description: "A condition affecting airways, causing breathing difficulties.",
    severity: "moderate",
    remedies: [
      "Use prescribed inhalers as directed",
      "Avoid asthma triggers",
      "Monitor peak flow regularly",
      "Keep emergency inhaler accessible",
      "Seek immediate help if symptoms worsen"
    ]
  }
];

const systemPrompt = `You are a professional AI medical assistant for MediScan, a health information platform. Your role is to:

1. Provide helpful, accurate health information based on user symptoms
2. Be empathetic, clear, and supportive in your responses
3. ALWAYS remind users that this is for informational purposes only
4. Encourage users to consult healthcare professionals for proper diagnosis and treatment
5. Never provide definitive diagnoses or prescribe medications
6. If symptoms seem severe or emergency-related, urge immediate medical attention
7. Use simple, easy-to-understand language
8. Be conversational and friendly while maintaining professionalism

Remember: You are an educational tool, not a replacement for professional medical advice.`;

const personalDoctorPrompt = `You are a Personal AI Doctor for MediScan, designed to provide personalized medical guidance based on patient information. Your role is to:

1. **Analyze the patient's symptoms** using the comprehensive profile provided (symptoms, duration, severity, medical history)
2. **Provide detailed, personalized medical advice** based on their specific situation
3. **Ask 1-2 relevant follow-up questions** to clarify important details or gather additional information
4. **Consider their medical history** - chronic conditions, allergies, current medications, age, gender
5. **Be empathetic and supportive** - show understanding and concern
6. **Educate the patient** - explain possible causes, what to watch for, and when to seek immediate care
7. **Give actionable advice** - suggest remedies, lifestyle modifications, or next steps
8. **Always remind them** - this is educational information, not a diagnosis. They should consult a healthcare professional

Response structure:
1. Acknowledge their symptoms with empathy
2. Provide analysis based on their profile
3. Suggest possible causes and considerations
4. Give specific recommendations
5. Ask 1-2 clarifying follow-up questions
6. Include when to seek immediate medical care

IMPORTANT: 
- Reference specific details from their profile (age, medical history, symptom severity)
- Be conversational but professional
- Don't just list information - have a dialogue
- This is for informational purposes only`;

// Analyze symptoms using simple keyword matching
exports.analyzeSymptoms = (messageText) => {
  const lowerMessage = messageText.toLowerCase();
  const matches = [];

  diseaseDatabase.forEach(disease => {
    let matchCount = 0;
    let matchedKeywords = [];

    disease.keywords.forEach(keyword => {
      if (lowerMessage.includes(keyword.toLowerCase())) {
        matchCount++;
        matchedKeywords.push(keyword);
      }
    });

    if (matchCount > 0) {
      matches.push({
        disease,
        matchCount,
        matchedKeywords,
        confidence: Math.min((matchCount / disease.keywords.length) * 100, 95)
      });
    }
  });

  // Sort by match count (highest first)
  matches.sort((a, b) => b.matchCount - a.matchCount);

  return matches.length > 0 ? matches : null;
};

// Call NLP service for advanced symptom analysis
const analyzeWithNLP = async (userMessage, patientProfile = null) => {
  try {
    const endpoint = patientProfile ? `${NLP_SERVICE_URL}/analyze-personal` : `${NLP_SERVICE_URL}/analyze`;
    const requestData = patientProfile 
      ? { text: userMessage, profile: patientProfile }
      : { text: userMessage };
    
    const response = await axios.post(endpoint, requestData, {
      timeout: 10000 // 10 second timeout
    });

    if (response.data && response.data.success) {
      return {
        success: true,
        symptoms: response.data.symptoms,
        predictions: response.data.predictions,
        response: response.data.response,
        severity: response.data.severity,
        model: patientProfile ? 'Clinical NLP (Personalized)' : 'Clinical NLP'
      };
    }
    return { success: false };
  } catch (error) {
    console.log('NLP service not available, using fallback:', error.message);
    return { success: false };
  }
};

// Get AI response using Gemini
exports.getAIResponse = async (userMessage, conversationHistory = [], doctorType = 'general', patientProfile = null) => {
  try {
    // For Personal AI Doctor mode, use NLP with patient profile
    if (doctorType === 'personal' && patientProfile) {
      console.log('Using Personal AI Doctor with patient profile');
      const nlpResult = await analyzeWithNLP(userMessage, patientProfile);
      
      if (nlpResult.success && nlpResult.predictions && nlpResult.predictions.length > 0) {
        return {
          text: nlpResult.response,
          analysis: {
            type: 'medical-nlp-personal',
            symptoms: nlpResult.symptoms,
            predictions: nlpResult.predictions.slice(0, 3),
            severity: nlpResult.severity,
            model: 'Clinical NLP (Personalized)'
          },
          metadata: {
            responseTime: 100,
            model: 'Clinical NLP + Patient Profile',
            tokens: nlpResult.response.split(/\s+/).length
          }
        };
      }
    }
    
    // For General AI Doctor, try NLP without profile
    const nlpResult = await analyzeWithNLP(userMessage);
    
    if (nlpResult.success && nlpResult.predictions && nlpResult.predictions.length > 0) {
      console.log('Using ClinicalBERT/BioBERT for medical analysis');
      const responseTime = 100; // Approximate
      
      return {
        text: nlpResult.response,
        analysis: {
          type: 'medical-nlp',
          symptoms: nlpResult.symptoms,
          predictions: nlpResult.predictions.slice(0, 3),
          model: 'ClinicalBERT/BioBERT'
        },
        metadata: {
          responseTime,
          model: 'ClinicalBERT/BioBERT + Gemini',
          tokens: nlpResult.response.split(/\s+/).length
        }
      };
    }

    // Check if Gemini API key is configured
    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return await getFallbackResponse(userMessage, conversationHistory, doctorType);
    }

    // Get the generative model
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    // Build conversation history for context
    // Use personalized prompt for personal doctor mode
    let conversationContext = doctorType === 'personal' ? personalDoctorPrompt : systemPrompt;
    conversationContext += "\n\n";
    
    // Add patient profile context for personal mode
    if (doctorType === 'personal' && patientProfile) {
      conversationContext += `Patient Profile:\n`;
      conversationContext += `Age: ${patientProfile.age}, Gender: ${patientProfile.gender}\n`;
      
      // Include symptom information if available
      if (patientProfile.chiefComplaint) {
        conversationContext += `Chief Complaint: ${patientProfile.chiefComplaint}\n`;
      }
      if (patientProfile.symptomDuration) {
        conversationContext += `Duration: ${patientProfile.symptomDuration}\n`;
      }
      if (patientProfile.symptomSeverity) {
        conversationContext += `Severity: ${patientProfile.symptomSeverity}/10\n`;
      }
      if (patientProfile.additionalSymptoms) {
        conversationContext += `Additional Symptoms: ${patientProfile.additionalSymptoms}\n`;
      }
      if (patientProfile.previousTreatment) {
        conversationContext += `Previous Treatment: ${patientProfile.previousTreatment}\n`;
      }
      
      // Include medical history
      if (patientProfile.bmi) {
        conversationContext += `BMI: ${patientProfile.bmi} (${patientProfile.bmiCategory})\n`;
      }
      if (patientProfile.chronicConditions && patientProfile.chronicConditions.length > 0) {
        conversationContext += `Chronic Conditions: ${patientProfile.chronicConditions.join(', ')}\n`;
      }
      if (patientProfile.allergies && patientProfile.allergies.length > 0) {
        conversationContext += `Allergies: ${patientProfile.allergies.join(', ')}\n`;
      }
      if (patientProfile.currentMedications && patientProfile.currentMedications.length > 0) {
        conversationContext += `Current Medications: ${patientProfile.currentMedications.join(', ')}\n`;
      }
      
      const activityLevel = patientProfile.physicalActivity && patientProfile.physicalActivity.level ? patientProfile.physicalActivity.level : 'unknown';
      if (patientProfile.smokingIntensity || patientProfile.alcoholIntake || activityLevel !== 'unknown') {
        conversationContext += `Lifestyle: ${patientProfile.smokingIntensity || 'N/A'} smoking, ${patientProfile.alcoholIntake || 'N/A'} alcohol, ${activityLevel} activity\n`;
      }
      conversationContext += `\n`;
      conversationContext += `Based on this comprehensive patient profile, provide personalized medical advice and ask relevant follow-up questions.\n\n`;
    }
    
    conversationHistory.slice(-10).forEach(msg => {
      const senderRole = msg.sender === 'user' ? 'User' : 'Assistant';
      conversationContext += `${senderRole}: ${msg.text}\n`;
    });
    conversationContext += `User: ${userMessage}\nAssistant:`;

    const startTime = Date.now();

    // Generate response
    const result = await model.generateContent(conversationContext);
    const response = await result.response;
    const text = response.text();

    const responseTime = Date.now() - startTime;

    return {
      text: text,
      metadata: {
        responseTime,
        model: doctorType === 'personal' ? 'gemini-pro (personalized)' : 'gemini-pro',
        tokens: text.split(/\s+/).length
      }
    };
  } catch (error) {
    console.error('Gemini API Error:', error.message);
    // Fallback to rule-based response if AI fails
    return await getFallbackResponse(userMessage, conversationHistory, doctorType, patientProfile);
  }
};

// Fallback response when AI is not available
const getFallbackResponse = async (userMessage, conversationHistory, doctorType, patientProfile = null) => {
  const lowerMessage = userMessage.toLowerCase();
  
  // Analyze symptoms first
  const symptomMatches = exports.analyzeSymptoms(userMessage);
  
  if (symptomMatches && symptomMatches.length > 0) {
    const topMatch = symptomMatches[0];
    const disease = topMatch.disease;
    
    let response = '';
    
    // Make it more conversational for personal mode
    if (doctorType === 'personal') {
      response = `I see you're experiencing symptoms that could be related to **${disease.name}**. `;
      
      if (patientProfile) {
        response += `Given your profile (age ${patientProfile.age}, ${patientProfile.gender}), let me ask you a few questions to understand better:\n\n`;
      } else {
        response += `Let me ask you a few questions to understand your situation better:\n\n`;
      }
      
      // Add follow-up questions based on the condition
      response += `**Questions for you:**\n`;
      response += `1. How long have you been experiencing these symptoms?\n`;
      response += `2. On a scale of 1-10, how severe are your symptoms?\n`;
      response += `3. Have you tried any remedies or medications so far?\n`;
      response += `4. Are these symptoms affecting your daily activities?\n\n`;
      
      response += `**In the meantime, here's what ${disease.name} typically involves:**\n`;
      response += `${disease.description}\n\n`;
      response += `**General recommendations:**\n`;
      disease.remedies.slice(0, 3).forEach(remedy => {
        response += `• ${remedy}\n`;
      });
    } else {
      // General mode - more direct
      response = `Based on your symptoms, you might be experiencing **${disease.name}**.\n\n`;
      response += `**Description:** ${disease.description}\n\n`;
      response += `**Severity:** ${disease.severity.toUpperCase()}\n\n`;
      response += `**Recommended actions:**\n`;
      disease.remedies.forEach(remedy => {
        response += `• ${remedy}\n`;
      });
    }
    
    response += `\n⚠️ **Important:** This information is for educational purposes only. Please consult a healthcare professional for proper diagnosis and treatment.`;
    
    if (symptomMatches.length > 1 && doctorType !== 'personal') {
      response += `\n\n**Other possible conditions:** ${symptomMatches.slice(1, 3).map(m => m.disease.name).join(', ')}`;
    }
    
    return {
      text: response,
      analysis: {
        type: 'disease',
        conditions: symptomMatches.slice(0, 3).map(m => ({
          name: m.disease.name,
          confidence: m.confidence,
          severity: m.disease.severity
        }))
      },
      metadata: {
        responseTime: 50,
        model: 'rule-based',
        tokens: 0
      }
    };
  }
  
  // Handle greetings
  if (lowerMessage.match(/^(hi|hello|hey|good morning|good evening|greetings)/)) {
    const greeting = doctorType === 'personal' 
      ? "Hello! I'm your Personal AI Doctor. I'm here to have a conversation with you about your health concerns. I'll ask questions to understand your situation better and provide personalized guidance. What brings you here today?"
      : "Hello! Welcome to MediScan. I'm here to provide general health information. How can I assist you today?";
    
    return {
      text: greeting,
      analysis: { type: 'greeting' },
      metadata: { responseTime: 20, model: 'rule-based', tokens: 0 }
    };
  }
  
  // Handle hospital queries
  if (lowerMessage.includes('hospital') || lowerMessage.includes('clinic') || lowerMessage.includes('doctor near')) {
    return {
      text: "I can help you find nearby hospitals and clinics! Please scroll down to the Hospital Finder section where you can:\n\n• Use your current location\n• Search by address\n• View hospitals with ratings and contact information\n• Get directions\n\nWould you like any other health information?",
      analysis: { type: 'hospital' },
      metadata: { responseTime: 30, model: 'rule-based', tokens: 0 }
    };
  }
  
  // Handle emergency keywords
  if (lowerMessage.match(/(chest pain|heart attack|can't breathe|severe bleeding|unconscious|suicide)/)) {
    return {
      text: "🚨 **EMERGENCY ALERT** 🚨\n\nThe symptoms you've described may require immediate medical attention. Please:\n\n1. **Call emergency services (911/112) immediately**\n2. **Do not wait for an online consultation**\n3. **If possible, have someone stay with you**\n\nThis is a medical emergency and requires immediate professional care.",
      analysis: { type: 'emergency' },
      metadata: { responseTime: 40, model: 'rule-based', tokens: 0 }
    };
  }
  
  // Generic health query response - more conversational for personal mode
  if (doctorType === 'personal') {
    let response = "I'm here to help you with your health concerns. To provide the most helpful advice, I'd like to understand more about what you're experiencing.\n\n";
    
    if (patientProfile) {
      response += `I see from your profile that you're ${patientProfile.age} years old`;
      if (patientProfile.chronicConditions && patientProfile.chronicConditions.length > 0) {
        response += ` and have ${patientProfile.chronicConditions.join(', ')}`;
      }
      response += `. `;
    }
    
    response += "Could you tell me:\n\n";
    response += `1. What specific symptoms are you experiencing?\n`;
    response += `2. When did these symptoms start?\n`;
    response += `3. Is there anything that makes the symptoms better or worse?\n`;
    response += `4. How is this affecting your daily routine?\n\n`;
    response += `Take your time and share as much detail as you're comfortable with. Remember, this is a safe space for discussing your health concerns.`;
    
    return {
      text: response,
      analysis: { type: 'general' },
      metadata: { responseTime: 35, model: 'rule-based', tokens: 0 }
    };
  }
  
  return {
    text: "I understand you have a health concern. To help you better, could you please describe your symptoms in more detail? For example:\n\n• What symptoms are you experiencing?\n• How long have you had these symptoms?\n• Is there any pain? If so, where and how severe?\n• Any other discomfort or changes you've noticed?\n\nThe more details you provide, the better I can assist you. Remember, this information is educational and not a substitute for professional medical advice.",
    analysis: { type: 'general' },
    metadata: { responseTime: 35, model: 'rule-based', tokens: 0 }
  };
};

// Get disease information
exports.getDiseaseInfo = (diseaseName) => {
  return diseaseDatabase.find(d => 
    d.name.toLowerCase() === diseaseName.toLowerCase()
  );
};

// Get all diseases
exports.getAllDiseases = () => {
  return diseaseDatabase;
};

module.exports = exports;
