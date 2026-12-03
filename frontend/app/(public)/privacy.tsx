import React from 'react';

import { useI18n } from '@/i18n';
import { LegalScreen, type LegalSection } from '@/screens/LegalScreen';

const SECTIONS: LegalSection[] = [
  {
    heading: 'What Kaam is',
    body: [
      'Kaam connects people who do household work (cooking, cleaning, laundry and similar) with households in the San Francisco Bay Area that need help. Anyone can create an account with a mobile phone number. This policy explains what we collect and what we do with it.',
    ],
  },
  {
    heading: 'What we collect',
    body: [
      'Account: your mobile phone number, which is how you sign in, and the language you prefer.',
      'Profile: the name you choose to show, your city, the kinds of work you do or need, the days and times you are available, your experience and rate if you are a worker, your description, and any photos or videos you upload.',
      'Messages: the messages you send to other people through Kaam.',
      'Usage: basic technical information such as the time of your last activity, so we know whether to notify you.',
    ],
  },
  {
    heading: 'How we use it',
    body: [
      'To show you relevant matches, to let you and the other person talk to each other, to send you a one-time code when you sign in, and to tell you when someone has sent you a message.',
      'Your profile is visible to other signed-in Kaam users in the role opposite yours. Your phone number is not. It is shared with one other person only after you and that person have both agreed to connect.',
      'We do not sell your information, and we do not use it to advertise to you.',
    ],
  },
  {
    heading: 'SMS messages',
    body: [
      'When you enter your phone number to sign up or log in, you agree to receive a one-time login code by SMS. If you are connected with someone on Kaam, you may also receive a short text telling you that they have sent you a message.',
      'Message frequency varies. Message and data rates may apply. Reply STOP to any message to stop receiving texts, or HELP for help.',
      'No mobile information will be shared with third parties or affiliates for marketing or promotional purposes. Phone numbers are shared only with the service providers listed below, who send messages on our behalf, and with another Kaam user after you both agree to connect.',
    ],
  },
  {
    heading: 'Who we share it with',
    body: [
      'We use a small number of service providers to run Kaam: Amazon Web Services (accounts, file storage), Twilio (text messages), Neon (database), Vercel (hosting), and Anthropic (translating chat messages between English and Hindi). They process this information on our behalf and may not use it for their own purposes.',
      'We may also disclose information if the law requires it, or to protect someone from harm.',
    ],
  },
  {
    heading: 'Keeping and deleting your information',
    body: [
      'We keep your information while your account exists. You can delete your account at any time from the Settings screen. Deletion is scheduled 30 days out, and signing in again before then cancels it. After that we permanently delete your account, profile, photos, videos and messages.',
      'You can also ask us to delete your information by writing to the address below.',
    ],
  },
  {
    heading: 'Children',
    body: ['Kaam is for adults. Do not use Kaam if you are under 18.'],
  },
  {
    heading: 'Contact',
    body: [
      'Questions about this policy, or requests about your information, can go to vidit.batta@gmail.com.',
    ],
  },
];

const SECTIONS_HI: LegalSection[] = [
  {
    heading: 'Kaam क्या है',
    body: [
      'Kaam घरेलू काम (खाना बनाना, सफ़ाई, कपड़े धोना और ऐसे ही काम) करने वाले लोगों को सैन फ़्रांसिस्को बे एरिया के उन घरों से जोड़ता है जिन्हें मदद चाहिए। कोई भी मोबाइल फ़ोन नंबर से अकाउंट बना सकता है। यह नीति बताती है कि हम क्या जानकारी लेते हैं और उसका क्या करते हैं।',
    ],
  },
  {
    heading: 'हम क्या जानकारी लेते हैं',
    body: [
      'अकाउंट: आपका मोबाइल फ़ोन नंबर, जिससे आप लॉग इन करते हैं, और आपकी पसंद की भाषा।',
      'प्रोफ़ाइल: वह नाम जो आप दिखाना चाहते हैं, आपका शहर, आप किस तरह का काम करते हैं या चाहते हैं, आप किन दिनों और समय पर उपलब्ध हैं, अगर आप कामगार हैं तो आपका अनुभव और रेट, आपका विवरण, और आपकी अपलोड की गई कोई भी फ़ोटो या वीडियो।',
      'मैसेज: Kaam के ज़रिए आप दूसरे लोगों को जो मैसेज भेजते हैं।',
      'इस्तेमाल: बुनियादी तकनीकी जानकारी, जैसे आपकी आख़िरी गतिविधि का समय, ताकि हमें पता रहे कि आपको सूचना भेजनी है या नहीं।',
    ],
  },
  {
    heading: 'हम इसका इस्तेमाल कैसे करते हैं',
    body: [
      'आपको सही मैच दिखाने के लिए, आपको और दूसरे व्यक्ति को आपस में बात करने देने के लिए, लॉग इन करते समय आपको एक बार का कोड भेजने के लिए, और यह बताने के लिए कि किसी ने आपको मैसेज भेजा है।',
      'आपकी प्रोफ़ाइल दूसरी भूमिका वाले (कामगार या घर) लॉग इन किए हुए Kaam उपयोगकर्ताओं को दिखती है। आपका फ़ोन नंबर नहीं दिखता। यह केवल एक व्यक्ति के साथ तभी शेयर होता है जब आप दोनों जुड़ने के लिए सहमत हो जाते हैं।',
      'हम आपकी जानकारी बेचते नहीं हैं, और इसका इस्तेमाल आपको विज्ञापन दिखाने के लिए नहीं करते।',
    ],
  },
  {
    heading: 'SMS मैसेज',
    body: [
      'साइन अप या लॉग इन के लिए अपना फ़ोन नंबर डालकर आप SMS से एक बार का लॉगिन कोड पाने के लिए सहमत होते हैं। अगर आप Kaam पर किसी से जुड़े हैं, तो उनके मैसेज भेजने पर आपको इसकी जानकारी देने वाला एक छोटा टेक्स्ट भी मिल सकता है।',
      'मैसेज की संख्या अलग-अलग हो सकती है। मैसेज और डेटा शुल्क लग सकते हैं। टेक्स्ट बंद करने के लिए किसी भी मैसेज का जवाब STOP लिखकर दें, या मदद के लिए HELP लिखें।',
      'कोई भी मोबाइल जानकारी मार्केटिंग या प्रचार के लिए तीसरे पक्षों या सहयोगियों के साथ शेयर नहीं की जाएगी। फ़ोन नंबर केवल नीचे बताए गए सेवा प्रदाताओं के साथ शेयर होते हैं, जो हमारी ओर से मैसेज भेजते हैं, और किसी दूसरे Kaam उपयोगकर्ता के साथ तब, जब आप दोनों जुड़ने के लिए सहमत हों।',
    ],
  },
  {
    heading: 'हम इसे किसके साथ शेयर करते हैं',
    body: [
      'Kaam चलाने के लिए हम कुछ सेवा प्रदाताओं का इस्तेमाल करते हैं: Amazon Web Services (अकाउंट, फ़ाइल स्टोरेज), Twilio (टेक्स्ट मैसेज), Neon (डेटाबेस), Vercel (होस्टिंग), और Anthropic (चैट मैसेज का अंग्रेज़ी और हिन्दी के बीच अनुवाद)। वे यह जानकारी हमारी ओर से संभालते हैं और इसे अपने काम के लिए इस्तेमाल नहीं कर सकते।',
      'अगर कानून ज़रूरी बनाता है, या किसी को नुक़सान से बचाने के लिए, तो भी हम जानकारी दे सकते हैं।',
    ],
  },
  {
    heading: 'आपकी जानकारी रखना और डिलीट करना',
    body: [
      'जब तक आपका अकाउंट है, हम आपकी जानकारी रखते हैं। आप Settings स्क्रीन से कभी भी अपना अकाउंट डिलीट कर सकते हैं। डिलीट होना 30 दिन बाद तय होता है, और उससे पहले दोबारा लॉग इन करने पर यह रद्द हो जाता है। उसके बाद हम आपका अकाउंट, प्रोफ़ाइल, फ़ोटो, वीडियो और मैसेज हमेशा के लिए डिलीट कर देते हैं।',
      'आप नीचे दिए गए पते पर लिखकर भी हमसे अपनी जानकारी डिलीट करने के लिए कह सकते हैं।',
    ],
  },
  {
    heading: 'बच्चे',
    body: ['Kaam वयस्कों के लिए है। अगर आपकी उम्र 18 साल से कम है तो Kaam का इस्तेमाल न करें।'],
  },
  {
    heading: 'संपर्क',
    body: [
      'इस नीति के बारे में सवाल, या आपकी जानकारी से जुड़े अनुरोध, vidit.batta@gmail.com पर भेजे जा सकते हैं।',
    ],
  },
];

export default function Privacy() {
  const { lang } = useI18n();
  if (lang === 'hi') {
    return (
      <LegalScreen
        title="गोपनीयता नीति"
        updated="आख़िरी बदलाव: 20 सितंबर 2026"
        note="यह अंग्रेज़ी नीति का अनुवाद है। अगर दोनों में कोई अंतर हो, तो अंग्रेज़ी संस्करण लागू होगा।"
        sections={SECTIONS_HI}
        languageToggle
      />
    );
  }
  return (
    <LegalScreen
      title="Privacy Policy"
      updated="Last updated 20 September 2026"
      sections={SECTIONS}
      languageToggle
    />
  );
}
