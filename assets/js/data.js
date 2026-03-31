const DATA_PATH_ROOT = '../data/patients.json';
const DATA_PATH_PAGES = '../data/patients.json';
const NEW_PATIENTS_KEY = 'qcare_new_patients';

let _patientsCache = null;

/**
 * Get new patients from localStorage
 */
function getNewPatientsFromStorage() {
  try {
    return JSON.parse(localStorage.getItem(NEW_PATIENTS_KEY) || '[]');
  } catch (e) {
    console.error('Error reading new patients from storage:', e);
    return [];
  }
}

/**
 * Save new patients to localStorage
 */
function saveNewPatientsToStorage(patients) {
  localStorage.setItem(NEW_PATIENTS_KEY, JSON.stringify(patients));
}

/**
 * Fetch patients data from JSON and merge with localStorage.
 * Determines the correct path based on current page depth.
 */
async function fetchPatients() {
  if (_patientsCache) {
    // Merge cached data with new patients from storage
    const newPatients = getNewPatientsFromStorage();
    return [..._patientsCache, ...newPatients];
  }

  // Determine the path based on current location
  const isInPages = window.location.pathname.includes('/pages/');
  const path = isInPages ? '../data/patients.json' : 'data/patients.json';

  try {
    const res = await fetch(path);
    if (!res.ok) throw new Error('Network response was not ok');
    _patientsCache = await res.json();
    
    // Merge with new patients from localStorage
    const newPatients = getNewPatientsFromStorage();
    return [..._patientsCache, ...newPatients];
  } catch (e) {
    console.error('Failed to load patients data:', e);
    return getNewPatientsFromStorage(); // Return at least new patients
  }
}

/**
 * Get all patients.
 */
async function getAllPatients() {
  return await fetchPatients();
}

/**
 * Get a single patient by ID.
 */
async function getPatientById(id) {
  const patients = await fetchPatients();
  return patients.find(p => p.id === id) || null;
}

/**
 * Search patients by name or NIK.
 */
async function searchPatients(query) {
  const patients = await fetchPatients();
  const q = query.toLowerCase().trim();
  if (!q) return patients;
  return patients.filter(p =>
    p.nama.toLowerCase().includes(q) ||
    p.nik.includes(q) ||
    p.id.toLowerCase().includes(q)
  );
}

/**
 * Add a new patient and save to localStorage.
 * Generates a new ID based on existing patients.
 */
async function addNewPatient(patientData) {
  try {
    // Get all patients to generate new ID
    const allPatients = await fetchPatients();
    
    // Generate new ID (P001, P002, etc.)
    const maxId = allPatients.reduce((max, p) => {
      const num = parseInt(p.id.substring(1));
      return num > max ? num : max;
    }, 0);
    
    const newId = `P${String(maxId + 1).padStart(3, '0')}`;

    // Create new patient object with generated ID
    const newPatient = {
      id: newId,
      ...patientData
    };

    // Get existing new patients from storage
    let newPatients = getNewPatientsFromStorage();
    
    // Add new patient
    newPatients.push(newPatient);
    
    // Save to localStorage
    saveNewPatientsToStorage(newPatients);

    // Clear cache so next fetch will get updated data
    _patientsCache = null;

    console.log('New patient added:', newPatient);
    return newPatient;
  } catch (e) {
    console.error('Error adding new patient:', e);
    throw e;
  }
}

/**
 * REFERRAL SYSTEM
 */
const REFERRAL_KEY = 'qcare_referrals';
const EXAMINATION_KEY = 'qcare_examinations';

function getReferrals() {
  try {
    return JSON.parse(localStorage.getItem(REFERRAL_KEY) || '[]');
  } catch (e) {
    console.error('Error reading referrals:', e);
    return [];
  }
}

function saveReferrals(referrals) {
  localStorage.setItem(REFERRAL_KEY, JSON.stringify(referrals));
}

/**
 * Petugas membuat referral untuk dokter
 */
async function createReferral(patientId, reason, notes = '') {
  try {
    const patient = await getPatientById(patientId);
    if (!patient) throw new Error('Patient not found');

    const referral = {
      id: `REF-${Date.now()}`,
      patientId: patientId,
      patientName: patient.nama,
      patientNIK: patient.nik,
      reason: reason,
      notes: notes,
      status: 'pending', // pending, completed
      createdAt: new Date().toISOString(),
      completedAt: null,
      doctorNotes: null
    };

    let referrals = getReferrals();
    referrals.push(referral);
    saveReferrals(referrals);

    return referral;
  } catch (e) {
    console.error('Error creating referral:', e);
    throw e;
  }
}

/**
 * Get referrals untuk dokter (yang belum completed)
 */
function getPendingReferrals() {
  const referrals = getReferrals();
  return referrals.filter(r => r.status === 'pending').sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

/**
 * Get semua referral untuk dokter (including completed)
 */
function getAllReferralsForDoctor() {
  return getReferrals().sort((a, b) => 
    new Date(b.createdAt) - new Date(a.createdAt)
  );
}

/**
 * Get examination data
 */
function getExaminations(patientId) {
  try {
    const data = JSON.parse(localStorage.getItem(EXAMINATION_KEY) || '{}');
    return data[patientId] || [];
  } catch (e) {
    console.error('Error reading examinations:', e);
    return [];
  }
}

/**
 * Dokter menambahkan hasil pemeriksaan
 */
async function addExamination(patientId, examinationData) {
  try {
    const patient = await getPatientById(patientId);
    if (!patient) throw new Error('Patient not found');

    const examination = {
      id: `EXM-${Date.now()}`,
      patientId: patientId,
      date: examinationData.date || new Date().toISOString().split('T')[0],
      doctor: examinationData.doctor || 'Dr. Shou Tucker',
      symptoms: examinationData.symptoms || '',
      diagnosis: examinationData.diagnosis || '',
      treatment: examinationData.treatment || '',
      medicines: examinationData.medicines || [],
      labRequests: examinationData.labRequests || [],
      notes: examinationData.notes || '',
      createdAt: new Date().toISOString()
    };

    let allData = JSON.parse(localStorage.getItem(EXAMINATION_KEY) || '{}');
    if (!allData[patientId]) {
      allData[patientId] = [];
    }
    allData[patientId].push(examination);
    localStorage.setItem(EXAMINATION_KEY, JSON.stringify(allData));

    // Update patient riwayat
    let patients = await fetchPatients();
    const patientIndex = patients.findIndex(p => p.id === patientId);
    if (patientIndex !== -1) {
      if (!patients[patientIndex].riwayat) {
        patients[patientIndex].riwayat = [];
      }
      patients[patientIndex].riwayat.push({
        tanggal: examination.date,
        diagnosa: examination.diagnosis,
        tindakan: examination.treatment,
        dokter: examination.doctor
      });
    }

    // Update referral status
    let referrals = getReferrals();
    const referralIndex = referrals.findIndex(r => r.patientId === patientId && r.status === 'pending');
    if (referralIndex !== -1) {
      referrals[referralIndex].status = 'completed';
      referrals[referralIndex].completedAt = new Date().toISOString();
      referrals[referralIndex].doctorNotes = examination;
      saveReferrals(referrals);
    }

    return examination;
  } catch (e) {
    console.error('Error adding examination:', e);
    throw e;
  }
}

/**
 * Delete a patient from the system
 */
async function deletePatient(patientId) {
  try {
    let newPatients = getNewPatientsFromStorage();
    
    // Remove patient from new patients
    newPatients = newPatients.filter(p => p.id !== patientId);
    saveNewPatientsToStorage(newPatients);

    // Also delete from examination records
    let allData = JSON.parse(localStorage.getItem(EXAMINATION_KEY) || '{}');
    delete allData[patientId];
    localStorage.setItem(EXAMINATION_KEY, JSON.stringify(allData));

    // Delete associated referrals
    let referrals = getReferrals();
    referrals = referrals.filter(r => r.patientId !== patientId);
    saveReferrals(referrals);

    // Clear cache
    _patientsCache = null;

    console.log('Patient deleted:', patientId);
    return true;
  } catch (e) {
    console.error('Error deleting patient:', e);
    throw e;
  }
}

