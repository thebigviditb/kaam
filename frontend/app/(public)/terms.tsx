import React from 'react';

import { useI18n } from '@/i18n';
import { LegalScreen, type LegalSection } from '@/screens/LegalScreen';

const SECTIONS: LegalSection[] = [
  {
    heading: 'The service',
    body: [
      'Kaam is a place where people looking for household work and households looking for help can find each other and talk. Kaam is an introduction service. We are not an employer, an agency, or a party to any arrangement you make with someone you meet here.',
      'We do not run background checks, verify skills, or guarantee that anyone is who they say they are. Use your judgement, meet safely, and agree terms directly with the other person.',
    ],
  },
  {
    heading: 'If you hire someone through Kaam',
    body: [
      'If you are a household and you hire someone you meet on Kaam, you are the one hiring them, not Kaam. You are responsible for following the laws that apply to you as a household employer.',
      'Depending on the work, this can include: checking that the person is allowed to work in the United States (Form I-9) where the law requires it; paying at least minimum wage and any overtime owed; following California\'s Domestic Worker Bill of Rights and similar local rules; and paying household employment taxes (see IRS Publication 926).',
      'You may not refuse, treat differently, or ask about someone because of their citizenship, immigration status, national origin, accent, religion, caste, sex, age, disability, or any other characteristic protected by law, except where the law specifically requires it.',
      'Kaam does not check anyone\'s right to work, does not give legal or tax advice, and does not take part in hiring or pay. If you are unsure what applies to you, ask a lawyer or tax professional.',
      'Child care and elder care: Kaam does not screen, check references or run background checks on anyone, and does not supervise any care. If you are looking for someone to care for a child or an older adult, you choose and supervise that person. Before leaving anyone in their care, meet them in person, check their references and ID, and consider a background check.',
    ],
  },
  {
    heading: 'If you work for a household',
    body: [
      'You agree on your work, pay, and schedule directly with the household. Kaam never charges workers. Only take work you are legally allowed to do, and keep your own record of hours and pay.',
    ],
  },
  {
    heading: 'Your account',
    body: [
      'You need a mobile phone number to use Kaam, and you must be at least 18. Keep your phone secure, since anyone who can receive your codes can sign in as you. One account per person.',
      'Give accurate information in your profile. Do not impersonate anyone.',
    ],
  },
  {
    heading: 'Text messages',
    body: [
      'By entering your phone number you agree to receive a one-time login code by SMS. If you connect with someone, you may also receive a short text when they message you. Message frequency varies.',
      'Message and data rates may apply. Reply STOP to stop receiving texts and HELP for help. Stopping texts does not delete your account, but you will need another way to receive your login code.',
      'Carriers are not liable for delayed or undelivered messages.',
    ],
  },
  {
    heading: 'How to behave',
    body: [
      'Be respectful. Do not harass anyone, lie about who you are, post content that is not yours, or use Kaam for anything unlawful.',
      'You can report anyone from their profile or from a chat. We may suspend or remove accounts that break these rules.',
    ],
  },
  {
    heading: 'Your content',
    body: [
      'The photos, videos and text you put on Kaam remain yours. You give us permission to show them to other Kaam users so the service can work. Only upload things you have the right to share.',
    ],
  },
  {
    heading: 'No warranty, and limits',
    body: [
      'Kaam is provided as it is, without warranties. We are not responsible for the conduct of anyone you meet through Kaam, for work performed or not performed, for payment between you, or for any loss arising from an arrangement you make.',
      'To the extent the law allows, our total liability to you is limited to the amount you have paid us, which today is nothing.',
    ],
  },
  {
    heading: 'Changes and contact',
    body: [
      'We may update these terms as Kaam develops. Continuing to use Kaam means you accept the current terms.',
      'Questions can go to vidit.batta@gmail.com.',
    ],
  },
];

const SECTIONS_HI: LegalSection[] = [
  {
    heading: 'यह सेवा',
    body: [
      'Kaam एक ऐसी जगह है जहाँ घरेलू काम ढूँढने वाले लोग और मदद ढूँढने वाले घर एक-दूसरे को ढूँढ सकते हैं और बात कर सकते हैं। Kaam एक परिचय सेवा है। हम नियोक्ता (employer) या एजेंसी नहीं हैं, और यहाँ मिले किसी व्यक्ति के साथ आपकी किसी भी व्यवस्था में शामिल नहीं हैं।',
      'हम बैकग्राउंड चेक नहीं करते, किसी के हुनर की जाँच नहीं करते, और यह गारंटी नहीं देते कि कोई व्यक्ति वही है जो वह कहता है। अपनी समझ से काम लें, सुरक्षित तरीके से मिलें, और शर्तें सीधे दूसरे व्यक्ति के साथ तय करें।',
    ],
  },
  {
    heading: 'अगर आप Kaam के ज़रिए किसी को काम पर रखते हैं',
    body: [
      'अगर आप एक घर (household) हैं और Kaam पर मिले किसी व्यक्ति को काम पर रखते हैं, तो काम पर रखने वाले आप हैं, Kaam नहीं। घरेलू नियोक्ता के रूप में आप पर लागू होने वाले कानूनों का पालन करने की ज़िम्मेदारी आपकी है।',
      'काम के अनुसार इसमें यह शामिल हो सकता है: जहाँ कानून ज़रूरी बनाता है, वहाँ यह जाँचना कि व्यक्ति को अमेरिका में काम करने की अनुमति है (Form I-9); कम से कम न्यूनतम वेतन (minimum wage) और बकाया ओवरटाइम देना; कैलिफ़ोर्निया के Domestic Worker Bill of Rights और ऐसे ही स्थानीय नियमों का पालन करना; और घरेलू रोज़गार टैक्स भरना (IRS Publication 926 देखें)।',
      'आप किसी को उसकी नागरिकता, इमिग्रेशन स्थिति, मूल देश, लहजे, धर्म, जाति, लिंग, उम्र, विकलांगता, या कानून द्वारा सुरक्षित किसी अन्य विशेषता के कारण मना नहीं कर सकते, उसके साथ अलग व्यवहार नहीं कर सकते, या उसके बारे में सवाल नहीं पूछ सकते, सिवाय वहाँ जहाँ कानून ख़ास तौर पर इसकी माँग करता है।',
      'Kaam किसी के काम करने के अधिकार की जाँच नहीं करता, क़ानूनी या टैक्स सलाह नहीं देता, और काम पर रखने या वेतन में कोई भूमिका नहीं निभाता। अगर आपको पक्का नहीं पता कि आप पर क्या लागू होता है, तो किसी वकील या टैक्स विशेषज्ञ से पूछें।',
      'बच्चों और बुज़ुर्गों की देखभाल: Kaam किसी की जाँच नहीं करता, रेफ़रेंस नहीं जाँचता, बैकग्राउंड चेक नहीं करता, और किसी भी देखभाल की निगरानी नहीं करता। अगर आप किसी बच्चे या बुज़ुर्ग की देखभाल के लिए किसी को ढूँढ रहे हैं, तो उस व्यक्ति को चुनना और उसकी निगरानी करना आपकी ज़िम्मेदारी है। किसी को भी देखभाल सौंपने से पहले उनसे आमने-सामने मिलें, उनके रेफ़रेंस और पहचान पत्र (ID) जाँचें, और बैकग्राउंड चेक करवाने पर विचार करें।',
    ],
  },
  {
    heading: 'अगर आप किसी घर के लिए काम करते हैं',
    body: [
      'आप अपना काम, वेतन और समय सीधे उस घर के साथ तय करते हैं। Kaam कामगारों से कभी कोई पैसा नहीं लेता। केवल वही काम लें जिसे करने की आपको क़ानूनी अनुमति है, और अपने घंटों और वेतन का अपना रिकॉर्ड रखें।',
    ],
  },
  {
    heading: 'आपका अकाउंट',
    body: [
      'Kaam इस्तेमाल करने के लिए आपके पास मोबाइल फ़ोन नंबर होना चाहिए और आपकी उम्र कम से कम 18 साल होनी चाहिए। अपना फ़ोन सुरक्षित रखें, क्योंकि जिसे भी आपके कोड मिल सकते हैं वह आपके रूप में लॉग इन कर सकता है। एक व्यक्ति, एक अकाउंट।',
      'अपनी प्रोफ़ाइल में सही जानकारी दें। किसी और का रूप धारण न करें।',
    ],
  },
  {
    heading: 'टेक्स्ट मैसेज',
    body: [
      'अपना फ़ोन नंबर डालकर आप SMS से एक बार का लॉगिन कोड पाने के लिए सहमत होते हैं। अगर आप किसी से जुड़ते हैं, तो उनके मैसेज भेजने पर आपको एक छोटा टेक्स्ट भी मिल सकता है। मैसेज की संख्या अलग-अलग हो सकती है।',
      'मैसेज और डेटा शुल्क लग सकते हैं। टेक्स्ट बंद करने के लिए STOP और मदद के लिए HELP लिखकर जवाब दें। टेक्स्ट बंद करने से आपका अकाउंट डिलीट नहीं होता, लेकिन लॉगिन कोड पाने के लिए आपको कोई और तरीका चाहिए होगा।',
      'देर से पहुँचे या न पहुँचे मैसेज के लिए मोबाइल कंपनियाँ ज़िम्मेदार नहीं हैं।',
    ],
  },
  {
    heading: 'कैसे व्यवहार करें',
    body: [
      'सम्मान से पेश आएँ। किसी को परेशान न करें, अपने बारे में झूठ न बोलें, ऐसी सामग्री पोस्ट न करें जो आपकी नहीं है, और Kaam का इस्तेमाल किसी भी गैर-क़ानूनी काम के लिए न करें।',
      'आप किसी की भी शिकायत उनकी प्रोफ़ाइल या चैट से कर सकते हैं। इन नियमों को तोड़ने वाले अकाउंट हम निलंबित कर सकते हैं या हटा सकते हैं।',
    ],
  },
  {
    heading: 'आपकी सामग्री',
    body: [
      'Kaam पर डाली गई आपकी फ़ोटो, वीडियो और टेक्स्ट आपके ही रहते हैं। आप हमें इन्हें दूसरे Kaam उपयोगकर्ताओं को दिखाने की अनुमति देते हैं ताकि सेवा काम कर सके। केवल वही चीज़ें अपलोड करें जिन्हें शेयर करने का आपको अधिकार है।',
    ],
  },
  {
    heading: 'कोई वारंटी नहीं, और सीमाएँ',
    body: [
      'Kaam जैसा है वैसा ही दिया जाता है, बिना किसी वारंटी के। Kaam के ज़रिए मिले किसी व्यक्ति के व्यवहार, किए गए या न किए गए काम, आपके बीच के भुगतान, या आपकी किसी व्यवस्था से हुए किसी नुक़सान के लिए हम ज़िम्मेदार नहीं हैं।',
      'जहाँ तक कानून अनुमति देता है, आपके प्रति हमारी कुल ज़िम्मेदारी उतनी ही है जितना आपने हमें भुगतान किया है, जो आज शून्य है।',
    ],
  },
  {
    heading: 'बदलाव और संपर्क',
    body: [
      'Kaam के विकास के साथ हम इन शर्तों को बदल सकते हैं। Kaam का इस्तेमाल जारी रखने का मतलब है कि आप मौजूदा शर्तें स्वीकार करते हैं।',
      'सवाल vidit.batta@gmail.com पर भेजे जा सकते हैं।',
    ],
  },
];

export default function Terms() {
  const { lang } = useI18n();
  if (lang === 'hi') {
    return (
      <LegalScreen
        title="सेवा की शर्तें"
        updated="आख़िरी बदलाव: 24 दिसंबर 2026"
        note="यह अंग्रेज़ी शर्तों का अनुवाद है। अगर दोनों में कोई अंतर हो, तो अंग्रेज़ी संस्करण लागू होगा।"
        sections={SECTIONS_HI}
        languageToggle
      />
    );
  }
  return (
    <LegalScreen
      title="Terms of Service"
      updated="Last updated 24 December 2026"
      sections={SECTIONS}
      languageToggle
    />
  );
}
