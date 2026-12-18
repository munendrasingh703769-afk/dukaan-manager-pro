'use client';
export default function CustomerError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center bg-gray-50">
      <p className="text-base font-bold text-gray-800 mb-2">पेज लोड होने में समस्या आई</p>
      <button onClick={() => reset()} className="bg-blue-600 text-white px-5 py-2 rounded-xl text-sm font-bold">दोबारा कोशिश करें</button>
    </div>
  );
}
