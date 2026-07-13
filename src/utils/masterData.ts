import { Pokja, UserProfile, UserRole, TargetLocation } from '../types';

export const MASTER_POKJA_DATA: Pokja[] = [
  {
    id: 'brian',
    khkName: 'Brian Milano Sabrina',
    phkList: [
      {
        name: 'Eti Pujiastuti',
        schools: ['SD Muhammadiyah Karangkajen', 'SD Muhammadiyah Bausasran'],
        kampungs: [
          'Gemblakan Atas',
          'Ledok Tukangan',
          'Tukangan',
          'Tegal Lempuyangan',
          'Lempuyangan',
          'Gemblakan Bawah',
          'Suryatmajan',
          'Bausasran',
          'Macanan',
          'Sosrokusuman'
        ]
      },
      {
        name: 'Davit Lutviantara',
        schools: ['SD Muhammadiyah Kleco', 'SD Muhammadiyah Pakel'],
        kampungs: [
          'Gedongan',
          'Basen',
          'Alun-alun',
          'Purbayan',
          'Giwangan',
          'Mrican',
          'Malangan',
          'Glagah',
          'Glagah Sari',
          'Ronodigdayan',
          'Ledok Macanan'
        ]
      },
      {
        name: 'Siti Nur Khasanah',
        schools: ['SMA Muhammadiyah 7 Yogyakarta', 'SD Negeri Pujokusuman'],
        kampungs: [
          'Patangpuluhan',
          'Sindurejan',
          'Dipowinatan',
          'Keparakan Kidul',
          'Gowongan',
          'Penumping',
          'Pujokusuman',
          'Jogoyudan',
          'Purbonegaran',
          'Tegal Kemuning'
        ]
      }
    ]
  },
  {
    id: 'yugo',
    khkName: 'Yugo Saputro',
    phkList: [
      {
        name: 'Ana Puri',
        schools: ['SMP Muhammadiyah 3 Yogyakarta'],
        kampungs: [
          'Gedongkuning',
          'Rejowinangun',
          'Prenggan',
          'Pilahan',
          'Tegalgendu',
          'Tinalan',
          'Kauman',
          'Langenastran',
          'Sitisewu'
        ]
      },
      {
        name: 'Fica Munawaroh',
        schools: ['SMA Muhammadiyah 3 Yogyakarta'],
        kampungs: [
          'Kumendaman',
          'Suryodiningratan',
          'Minggiran',
          'Mangkuyudan',
          'Danunegaran',
          'Ngadinegaran',
          'Mantrijeron',
          'Pugeran',
          'Ketandan',
          'Pajeksan'
        ]
      },
      {
        name: 'Prima Dwi Pradana',
        schools: ['TK/Day Sang Timur Yogyakarta', 'SD Sang Timur Yogyakarta'],
        kampungs: [
          'Jatimulyo',
          'Tegalrejo',
          'Sosrowijayan Wetan',
          'Jogonegaran',
          'Kricak Kidul',
          'Gamelan',
          'Kadipaten Kidul',
          'Mangunegaran',
          'Bangunrejo'
        ]
      },
      {
        name: 'Suprihatin',
        schools: ['SD Joannes Bosco', 'SMP Joannes Bosco'],
        kampungs: [
          'Kuncen',
          'Gampingan',
          'Wirobrajan',
          'Singosaren',
          'Ketanggungan',
          'Tegalmulyo',
          'Ratmakan',
          'Panembahan',
          'Ngupasan'
        ]
      }
    ]
  },
  {
    id: 'sri',
    khkName: 'Sri Windarsih',
    phkList: [
      {
        name: 'Hartinah',
        schools: ['SD Muhammadiyah Purwodiningratan', 'SMA Muhammadiyah 5 Yogyakarta'],
        kampungs: [
          'Ngampilan',
          'Ngadiwinatan',
          'Serangan',
          'Notoprajan',
          'Suronatan',
          'Pathuk',
          'Karangwaru Lor',
          'Karangwaru Kidul',
          'Kadipaten Wetan',
          'Keparakan Lor'
        ]
      },
      {
        name: 'Indera Dwi Pratiwi',
        schools: ['SMK Muhammadiyah 3 Yogyakarta', 'TK Negeri 3 Yogyakarta'],
        kampungs: [
          'Yudonegaran',
          'Sayidan',
          'Prawirodirjan',
          'Bener',
          'Jagalan Ledoksari',
          'Purwodiningratan',
          'Petinggen',
          'Sidomulyo',
          'Tompeyan',
          'Demakan'
        ]
      },
      {
        name: 'R. Zaisul Hafid',
        schools: ['SD Muhammadiyah Pringgokusuman', 'SD Muhammadiyah Karangwaru'],
        kampungs: [
          'Purwokinanti',
          'Kepatihan',
          'Gunungketur',
          'Margoyasan',
          'Jagalan Beji',
          'Kauman',
          'Bangirejo',
          'Blunyahrejo',
          'Kadipaten Kulon',
          'Sudagaran'
        ]
      }
    ]
  },
  {
    id: 'novi',
    khkName: 'Novi Dian Safitri',
    phkList: [
      {
        name: 'Ari Tri Nugrahanti',
        schools: ['SD Muhammadiyah Gendeng'],
        kampungs: [
          'Demangan',
          'Pengok',
          'Pengok Kidul',
          'Sapen',
          'Cokrodiningratan',
          'Jetisharjo',
          'Gendeng',
          'Baciro',
          'Resonegaran',
          'Prawirotaman'
        ]
      },
      {
        name: 'Suprawoto',
        schools: ['SMP Muhammadiyah 1 Yogyakarta', 'SD Negeri 1 Ungaran'],
        kampungs: [
          'Tahunan',
          'Celeban',
          'Tempel Wirogunan',
          'Gandekan Lor',
          'Notoyudan',
          'Pringgokusuman',
          'Jlagran',
          'Kemetiran Kidul',
          'Sosrowijayan Kulon'
        ]
      },
      {
        name: 'Marsanti',
        schools: ['SD Negeri Tegalmulyo'],
        kampungs: [
          'Cokrodirjan',
          'Klitren Lor',
          'Iromejan',
          'Kepuh Balapan',
          'Mangkukusuman',
          'Danukusuman',
          'Baciro Sanggrahan',
          'Terban',
          'Sagan',
          'Tegalpanggung'
        ]
      },
      {
        name: 'Rifki Zulianto',
        schools: ['TK ABA Jogokariyan', 'SD Negeri Lempuyangwangi'],
        kampungs: [
          'Ngadisuryan',
          'Patehan',
          'Taman',
          'Ngasem',
          'Juminahan',
          'Jogokariyan',
          'Suryoputran',
          'Sutodirjan',
          'Kemetiran Lor'
        ]
      }
    ]
  },
  {
    id: 'aprillia',
    khkName: 'Aprillia Fitri R',
    phkList: [
      {
        name: 'Sapti Dani Hapsari',
        schools: ['SD Negeri Margoyasan', 'SMP Negeri 5 Yogyakarta'],
        kampungs: [
          'Sanggrahan',
          'Semaki Kulon',
          'Miliran',
          'Mujamuju',
          'Balirejo',
          'Semaki Gede',
          'Mergangsan Kidul',
          'Joyonegaran',
          'Nyutran',
          'Pandeyan',
          'Mergangsan Lor'
        ]
      },
      {
        name: 'Setyaji Wijayanto',
        schools: ['TK ABA Purwodiningratan', 'SD Muhammadiyah Miliran'],
        kampungs: [
          'Kotabaru',
          'Timuran',
          'Karangkajen',
          'Lowanu',
          'Brontokusuman',
          'Cokrokusuman',
          'Suryowijayan',
          'Gedongkiwo',
          'Karanganyar',
          'Wirogunan',
          'Sosrodipuran'
        ]
      },
      {
        name: 'Winda Mahanani',
        schools: ['TK Negeri Pembina', 'TK ABA Al-Iman'],
        kampungs: [
          'Warungboto',
          'Sorogenen',
          'Pingit',
          'Badran',
          'Bumijo',
          'Sorosutan',
          'Bintaran',
          'Gambiran',
          'Surokarsan',
          'Dukuh',
          'Sosromenduran'
        ]
      }
    ]
  }
];

// Generate User profiles from Master Pokja Data
export const getInitialUsers = (): UserProfile[] => {
  const users: UserProfile[] = [
    {
      id: 'admin_sys',
      name: 'System Admin',
      role: UserRole.ADMIN,
      email: 'binpotmas2025@gmail.com',
    },
    {
      id: 'fasi_gov',
      name: 'Fasilitator Pemerintahan Utama',
      role: UserRole.FASILITATOR,
      email: 'pemerintahan@satpolpp.go.id',
    }
  ];

  MASTER_POKJA_DATA.forEach((pokja) => {
    // KHK User
    users.push({
      id: `khk_${pokja.id}`,
      name: pokja.khkName,
      role: UserRole.KHK,
      email: `${pokja.khkName.toLowerCase().replace(/\s+/g, '')}@satpolpp.go.id`,
      pokjaId: pokja.id,
    });

    // PHK Users
    pokja.phkList.forEach((phk, index) => {
      users.push({
        id: `phk_${pokja.id}_${index}`,
        name: phk.name,
        role: UserRole.PHK,
        email: `${phk.name.toLowerCase().replace(/\s+/g, '')}@satpolpp.go.id`,
        pokjaId: pokja.id,
        khkName: pokja.khkName,
      });
    });
  });

  return users;
};

// Generate Target Locations from Master Pokja Data
export const getInitialTargets = (): TargetLocation[] => {
  const targets: TargetLocation[] = [];
  let idCounter = 1;

  MASTER_POKJA_DATA.forEach((pokja) => {
    pokja.phkList.forEach((phk) => {
      phk.schools.forEach((school) => {
        targets.push({
          id: `tgt_${idCounter++}`,
          type: 'Sekolah',
          name: school,
          phkName: phk.name,
          khkName: pokja.khkName,
        });
      });

      phk.kampungs.forEach((kampung) => {
        targets.push({
          id: `tgt_${idCounter++}`,
          type: 'Kampung',
          name: kampung,
          phkName: phk.name,
          khkName: pokja.khkName,
        });
      });
    });
  });

  return targets;
};
