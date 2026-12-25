export interface BdDivision {
  name: string;
  nameBn: string;
  districts: {
    name: string;
    nameBn: string;
    upazilas: string[];
  }[];
}

export const BD_DIVISIONS: BdDivision[] = [
  {
    name: 'Dhaka',
    nameBn: 'ঢাকা',
    districts: [
      {name: 'Dhaka', nameBn: 'ঢাকা', upazilas: ['Dhanmondi', 'Gulshan', 'Banani', 'Uttara', 'Mirpur', 'Mohammadpur', 'Motijheel', 'Badda', 'Savar', 'Keraniganj']},
      {name: 'Gazipur', nameBn: 'গাজীপুর', upazilas: ['Gazipur Sadar', 'Tongi', 'Kaliakair', 'Sreepur', 'Kapasia']},
      {name: 'Narayanganj', nameBn: 'নারায়ণগঞ্জ', upazilas: ['Narayanganj Sadar', 'Fatullah', 'Rupganj', 'Sonargaon', 'Bandar']},
      {name: 'Tangail', nameBn: 'টাঙ্গাইল', upazilas: ['Tangail Sadar', 'Mirzapur', 'Kalihati', 'Sakhipur']},
    ],
  },
  {
    name: 'Chattogram',
    nameBn: 'চট্টগ্রাম',
    districts: [
      {name: 'Chattogram', nameBn: 'চট্টগ্রাম', upazilas: ['Agrabad', 'Panchlaish', 'Nasirabad', 'Halishahar', 'Patenga', 'Kotwali', 'Sitakunda']},
      {name: "Cox's Bazar", nameBn: 'কক্সবাজার', upazilas: ["Cox's Bazar Sadar", 'Teknaf', 'Ukhiya', 'Chakaria', 'Ramu']},
      {name: 'Cumilla', nameBn: 'কুমিল্লা', upazilas: ['Cumilla Sadar', 'Laksam', 'Daudkandi', 'Chandina']},
    ],
  },
  {
    name: 'Sylhet',
    nameBn: 'সিলেট',
    districts: [
      {name: 'Sylhet', nameBn: 'সিলেট', upazilas: ['Zindabazar', 'Amberkhana', 'Subid Bazar', 'Sylhet Sadar', 'Beanibazar', 'Golapganj']},
      {name: 'Moulvibazar', nameBn: 'মৌলভীবাজার', upazilas: ['Moulvibazar Sadar', 'Sreemangal', 'Kulaura']},
    ],
  },
  {
    name: 'Rajshahi',
    nameBn: 'রাজশাহী',
    districts: [
      {name: 'Rajshahi', nameBn: 'রাজশাহী', upazilas: ['Boalia', 'Rajpara', 'Motihar', 'Shah Makhdum', 'Paba']},
      {name: 'Bogura', nameBn: 'বগুড়া', upazilas: ['Bogura Sadar', 'Sherpur', 'Shibganj']},
    ],
  },
  {
    name: 'Khulna',
    nameBn: 'খুলনা',
    districts: [
      {name: 'Khulna', nameBn: 'খুলনা', upazilas: ['Khalishpur', 'Sonadanga', 'Kotwali', 'Daulatpur']},
      {name: 'Jashore', nameBn: 'যশোর', upazilas: ['Jashore Sadar', 'Benapole', 'Jhikargachha']},
    ],
  },
  {
    name: 'Barishal',
    nameBn: 'বরিশাল',
    districts: [
      {name: 'Barishal', nameBn: 'বরিশাল', upazilas: ['Barishal Sadar', 'Bakerganj', 'Banaripara']},
      {name: 'Patuakhali', nameBn: 'পটুয়াখালী', upazilas: ['Patuakhali Sadar', 'Kuakata', 'Kalapara']},
    ],
  },
  {
    name: 'Rangpur',
    nameBn: 'রংপুর',
    districts: [
      {name: 'Rangpur', nameBn: 'রংপুর', upazilas: ['Rangpur Sadar', 'Mithapukur', 'Pirganj']},
      {name: 'Dinajpur', nameBn: 'দিনাজপুর', upazilas: ['Dinajpur Sadar', 'Birganj', 'Parbatipur']},
    ],
  },
  {
    name: 'Mymensingh',
    nameBn: 'ময়মনসিংহ',
    districts: [
      {name: 'Mymensingh', nameBn: 'ময়মনসিংহ', upazilas: ['Mymensingh Sadar', 'Trishal', 'Bhaluka']},
      {name: 'Jamalpur', nameBn: 'জামালপুর', upazilas: ['Jamalpur Sadar', 'Sarishabari']},
    ],
  },
];

export const BD_PHONE_REGEX = /^(\+?88)?01[3-9]\d{8}$/;

export function formatBDT(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

export function isValidBDPhone(phone: string): boolean {
  return BD_PHONE_REGEX.test(phone.replace(/[\s-]/g, ''));
}

export function buildWhatsAppUrl(phone: string, text?: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  let normalized = digits;
  if (normalized.startsWith('0') && normalized.length === 11) {
    normalized = `88${normalized}`;
  } else if (!normalized.startsWith('880') && normalized.length === 10 && normalized.startsWith('1')) {
    normalized = `880${normalized}`;
  }
  const base = `https://wa.me/${normalized}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}
