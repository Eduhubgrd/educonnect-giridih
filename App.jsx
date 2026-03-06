import React, { useState, useEffect } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getFirestore, collection, addDoc, onSnapshot, 
  deleteDoc, doc, signInAnonymously, onAuthStateChanged,
  signInWithCustomToken
} from 'firebase/firestore';
import { 
  getAuth as getFirebaseAuth, 
} from 'firebase/auth';
import { 
  GraduationCap, MapPin, Star, Users, Phone, Send, Check, 
  LayoutDashboard, LogOut, Lock, Trash2, Search, MessageSquare, X
} from 'lucide-react';

// Firebase Configuration (Empty strings will be filled by environment)
const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getFirebaseAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'educonnect-giridih';

export default function App() {
  const [user, setUser] = useState(null);
  const [activeForm, setActiveForm] = useState(null); 
  const [view, setView] = useState('home'); 
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [studentLeads, setStudentLeads] = useState([]);
  const [teacherLeads, setTeacherLeads] = useState([]);

  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    const studentCol = collection(db, 'artifacts', appId, 'public', 'data', 'students');
    const teacherCol = collection(db, 'artifacts', appId, 'public', 'data', 'teachers');

    const unsubStudents = onSnapshot(studentCol, (snapshot) => {
      setStudentLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => console.error(err));

    const unsubTeachers = onSnapshot(teacherCol, (snapshot) => {
      setTeacherLeads(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    }, (err) => console.error(err));

    return () => { unsubStudents(); unsubTeachers(); };
  }, [user]);

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    setLoading(true);
    const formData = new FormData(e.target);
    const data = Object.fromEntries(formData.entries());
    data.createdAt = new Date().toISOString();
    try {
      const collectionName = activeForm === 'student' ? 'students' : 'teachers';
      await addDoc(collection(db, 'artifacts', appId, 'public', 'data', collectionName), data);
      setFormSubmitted(true);
      setTimeout(() => { setActiveForm(null); setFormSubmitted(false); }, 3000);
    } catch (error) { console.error(error); } finally { setLoading(false); }
  };

  const handleDelete = async (coll, id) => {
    if (!window.confirm("Delete karein?")) return;
    try { await deleteDoc(doc(db, 'artifacts', appId, 'public', 'data', coll, id)); } catch (e) { console.error(e); }
  };

  const filteredStudents = studentLeads.filter(s => s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.area?.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredTeachers = teacherLeads.filter(t => t.name?.toLowerCase().includes(searchTerm.toLowerCase()) || t.area?.toLowerCase().includes(searchTerm.toLowerCase()));

  if (view === 'admin') {
    return (
      <div className="min-h-screen bg-slate-50 p-4 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center mb-10 bg-white p-6 rounded-3xl shadow-sm gap-4 border">
            <h1 className="text-2xl font-black flex items-center gap-2"><LayoutDashboard className="text-indigo-600"/> Admin Panel</h1>
            <input type="text" placeholder="Search..." className="w-full md:w-80 px-4 py-3 bg-slate-100 rounded-xl outline-none font-bold" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            <button onClick={() => setView('home')} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold flex items-center gap-2"><LogOut size={18}/> Home</button>
          </div>
          <div className="grid lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
              <div className="bg-indigo-600 p-6 text-white font-black uppercase tracking-tight flex justify-between">Students ({filteredStudents.length})</div>
              <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
                {filteredStudents.map(lead => (
                  <div key={lead.id} className="p-5 bg-slate-50 rounded-2xl border relative">
                    <button onClick={() => handleDelete('students', lead.id)} className="absolute right-4 top-4 text-slate-300 hover:text-red-500"><Trash2 size={20}/></button>
                    <h3 className="font-black text-lg uppercase">{lead.name}</h3>
                    <p className="text-xs font-bold text-indigo-600 mb-2">Class {lead.class} • {lead.subject}</p>
                    <div className="text-sm text-slate-500 font-bold mb-4 flex gap-4"><span>{lead.phone}</span><span>{lead.area}</span></div>
                    <a href={`https://wa.me/91${lead.phone}`} target="_blank" className="flex items-center justify-center gap-2 w-full bg-emerald-50 text-emerald-600 py-3 rounded-xl font-black border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all"><MessageSquare size={18}/> WhatsApp</a>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-3xl shadow-xl overflow-hidden">
              <div className="bg-emerald-600 p-6 text-white font-black uppercase tracking-tight">Teachers ({filteredTeachers.length})</div>
              <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
                {filteredTeachers.map(lead => (
                  <div key={lead.id} className="p-5 bg-slate-50 rounded-2xl border relative">
                    <button onClick={() => handleDelete('teachers', lead.id)} className="absolute right-4 top-4 text-slate-300 hover:text-red-500"><Trash2 size={20}/></button>
                    <h3 className="font-black text-lg uppercase">{lead.name}</h3>
                    <p className="text-xs font-bold text-emerald-600 mb-2">{lead.qualification} • {lead.subject}</p>
                    <div className="text-sm text-slate-500 font-bold mb-4 flex gap-4"><span>{lead.phone}</span><span>{lead.area}</span></div>
                    <a href={`https://wa.me/91${lead.phone}`} target="_blank" className="flex items-center justify-center gap-2 w-full bg-emerald-50 text-emerald-600 py-3 rounded-xl font-black border border-emerald-100 hover:bg-emerald-600 hover:text-white transition-all"><MessageSquare size={18}/> WhatsApp</a>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <nav className="p-6 flex justify-between items-center border-b">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-xl text-white shadow-lg"><GraduationCap size={24} /></div>
          <span className="text-xl font-black uppercase tracking-tighter">EduConnect <span className="text-indigo-600">Giridih</span></span>
        </div>
        <div className="flex gap-4">
          <button onClick={() => setActiveForm('student')} className="hidden md:block font-black text-indigo-600">Register</button>
          <button onClick={() => setActiveForm('teacher')} className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-black shadow-lg">Join as Teacher</button>
        </div>
      </nav>

      <section className="py-32 px-6 text-center">
        <h1 className="text-6xl md:text-8xl font-black tracking-tighter italic mb-6">GIRIDIH <span className="text-indigo-600">EDUCATION.</span></h1>
        <p className="text-xl text-slate-400 font-bold mb-10">Giridih ke best home tutors ab aapke mobile par.</p>
        <div className="flex flex-col md:flex-row justify-center gap-4">
          <button onClick={() => setActiveForm('student')} className="bg-indigo-600 text-white px-10 py-5 rounded-3xl font-black text-xl shadow-xl flex items-center justify-center gap-2">Tutor Khojein <Send size={20}/></button>
          <button onClick={() => setActiveForm('teacher')} className="bg-slate-900 text-white px-10 py-5 rounded-3xl font-black text-xl">Padhana Shuru Karein</button>
        </div>
      </section>

      {activeForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/90 backdrop-blur-sm" onClick={() => setActiveForm(null)}>
          <div className="bg-white w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl relative" onClick={e => e.stopPropagation()}>
            {formSubmitted ? (
              <div className="text-center py-10">
                <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-6"><Check size={40}/></div>
                <h2 className="text-3xl font-black mb-2 uppercase">Safal Hua!</h2>
                <p className="text-slate-400 font-bold">Hamari team aapse sampark karegi.</p>
              </div>
            ) : (
              <>
                <div className="flex justify-between items-center mb-8">
                  <h2 className="text-2xl font-black uppercase italic border-b-4 border-indigo-600">Registration</h2>
                  <button onClick={() => setActiveForm(null)} className="p-2 bg-slate-100 rounded-full"><X size={20}/></button>
                </div>
                <form onSubmit={handleFormSubmit} className="space-y-4">
                  <input required name="name" placeholder="Pura Naam" className="w-full bg-slate-50 p-4 rounded-xl font-bold outline-none border border-slate-100 focus:border-indigo-600" />
                  <input required name="phone" placeholder="WhatsApp Number" className="w-full bg-slate-50 p-4 rounded-xl font-bold outline-none border border-slate-100 focus:border-indigo-600" />
                  <input required name="subject" placeholder="Vishay (Subject)" className="w-full bg-slate-50 p-4 rounded-xl font-bold outline-none border border-slate-100 focus:border-indigo-600" />
                  <input required name="area" placeholder="Area (Giridih, Pachamba, etc.)" className="w-full bg-slate-50 p-4 rounded-xl font-bold outline-none border border-slate-100 focus:border-indigo-600" />
                  <button type="submit" disabled={loading} className="w-full bg-indigo-600 text-white py-5 rounded-2xl font-black text-xl shadow-lg mt-4">{loading ? "Saving..." : "Submit Karein"}</button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

      <footer className="p-10 bg-slate-50 flex justify-between items-center mt-20">
        <span className="font-black text-slate-300 tracking-widest text-sm">EDUCONNECT.GIRIDIH</span>
        <button onClick={() => setView('admin')} className="p-4 bg-slate-900 text-white rounded-2xl shadow-xl hover:scale-110 transition"><Lock size={20} /></button>
      </footer>
    </div>
  );
}

