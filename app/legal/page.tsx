import Link from 'next/link';

export default function LegalSafetyPage() {
  return (
    <main className="min-h-screen bg-slate-50 p-4 pb-20 text-slate-800">
      <div className="max-w-2xl mx-auto bg-white rounded-2xl p-5 shadow-sm border border-slate-200 space-y-4 text-xs leading-relaxed">
        <div className="flex justify-between items-center border-b pb-3">
          <h1 className="text-base font-black text-slate-900">⚖️ VyapaarSetu Legal Terms & Anti-Fraud Policy</h1>
          <Link href="/customer" className="text-blue-600 font-bold">← Home</Link>
        </div>
        <section className="space-y-1">
          <h2 className="font-black text-slate-900">1. Intermediary Safe Harbor (IT Act 2000, Section 79)</h2>
          <p>VyapaarSetu (www.vyapaarsetu.online) केवल एक डिजिटल टेक्नोलॉजी प्लेटफ़ॉर्म (Intermediary) है जो ग्राहकों को स्थानीय दुकानदारों, सर्विस प्रोवाइडर्स और व्यक्तिगत विक्रेताओं से जोड़ता है। किसी भी सामान, किराये या सेवा की गुणवत्ता, वैधता और लेन-देन के लिए संबंधित विक्रेता/सेवा प्रदाता ही पूर्ण रूप से जिम्मेदार है।</p>
        </section>
        <section className="space-y-1 bg-red-50 p-3 rounded-xl border border-red-200 text-red-950">
          <h2 className="font-black text-red-800">2. ग्राहकों के लिए अनिवार्य सुरक्षा नियम (Anti-Fraud Guidelines)</h2>
          <ul className="list-disc pl-4 space-y-1">
            <li>बिना सामान या सेवा देखे किसी को भी UPI, QR Code या लिंक के माध्यम से <b>Advance Payment</b> न करें।</li>
            <li>पुराना सामान खरीदते समय हमेशा सुरक्षित सार्वजनिक स्थान (Public Place) पर मिलकर सामान और पहचान की जांच करें।</li>
            <li>अत्यधिक कम कीमत वाले संदिग्ध ऑफर्स से सावधान रहें और तुरंत <b>Report Listing</b> बटन दबाएं।</li>
          </ul>
        </section>
        <section className="space-y-1">
          <h2 className="font-black text-slate-900">3. Grievance Officer & Law Enforcement Support</h2>
          <p>किसी भी धोखाधड़ी या आपत्तिजनक पोस्ट की शिकायत पर 24 से 48 घंटे के भीतर कार्रवाई की जाती है। साइबर सेल या पुलिस जांच के अनुरोध पर संबंधित यूजर के डिजिटल लॉग्स और रिकॉर्ड्स कानून के अनुसार उपलब्ध कराए जाते हैं।</p>
          <p className="font-bold text-slate-700 pt-1">Grievance Support Email: munendrasingh703769@gmail.com</p>
        </section>
      </div>
    </main>
  );
}
