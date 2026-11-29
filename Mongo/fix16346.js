const fs = require('fs');

const schedule = [
    { code: 'TVC', station: 'Thiruvananthapuram Central', arr: 'None', dep: '09:15' },
    { code: 'VAK', station: 'Varkala Sivagiri', arr: '09:51', dep: '09:52' },
    { code: 'QLN', station: 'Kollam Jn', arr: '10:22', dep: '10:25' },
    { code: 'KPY', station: 'Karunagappalli', arr: '10:49', dep: '10:50' },
    { code: 'KYJ', station: 'Kayamkulam Jn', arr: '11:06', dep: '11:08' },
    { code: 'HAD', station: 'Harippad', arr: '11:22', dep: '11:23' },
    { code: 'AMPA', station: 'Ambalappuzha', arr: '11:41', dep: '11:42' },
    { code: 'PNPR', station: 'Punnapura', arr: '11:46', dep: '11:46' },
    { code: 'ALLP', station: 'Alappuzha', arr: '11:52', dep: '11:55' },
    { code: 'SRTL', station: 'Cherthala', arr: '12:15', dep: '12:16' },
    { code: 'ERS', station: 'Ernakulam Jn', arr: '13:10', dep: '13:15' },
    { code: 'AWY', station: 'Aluva', arr: '13:38', dep: '13:40' },
    { code: 'TCR', station: 'Thrissur', arr: '14:30', dep: '14:33' },
    { code: 'SRR', station: 'Shoranur Jn', arr: '16:20', dep: '16:25' },
    { code: 'KTU', station: 'Kuttippuram', arr: '16:54', dep: '16:55' },
    { code: 'TIR', station: 'Tirur', arr: '17:13', dep: '17:15' },
    { code: 'PGI', station: 'Parappanangadi', arr: '17:29', dep: '17:30' },
    { code: 'CLT', station: 'Kozhikode', arr: '18:00', dep: '18:05' },
    { code: 'BDJ', station: 'Vadakara', arr: '18:38', dep: '18:40' },
    { code: 'TLY', station: 'Thalassery', arr: '18:58', dep: '19:00' },
    { code: 'CAN', station: 'Kannur', arr: '19:32', dep: '19:35' },
    { code: 'KPQ', station: 'Kannapuram', arr: '19:49', dep: '19:50' },
    { code: 'PAY', station: 'Payyanur', arr: '20:04', dep: '20:05' },
    { code: 'CHV', station: 'Charvattur', arr: '20:24', dep: '20:25' },
    { code: 'NLE', station: 'Nileshwar', arr: '20:32', dep: '20:33' },
    { code: 'KZE', station: 'Kanhangad', arr: '20:43', dep: '20:45' },
    { code: 'KGQ', station: 'Kasaragod', arr: '21:08', dep: '21:10' },
    { code: 'MAJN', station: 'Mangaluru Jn', arr: '22:45', dep: '22:50' },
    { code: 'SL', station: 'Surathkal', arr: '23:30', dep: '23:32' },
    { code: 'UD', station: 'Udupi', arr: '00:20', dep: '00:22' },
    { code: 'KUDA', station: 'Kundapura', arr: '00:48', dep: '00:50' },
    { code: 'BYNR', station: 'Mookambika Road Byndoor', arr: '01:20', dep: '01:22' },
    { code: 'BTJL', station: 'Bhatkal', arr: '01:40', dep: '01:42' },
    { code: 'MRDW', station: 'Murdeshwar', arr: '01:54', dep: '01:56' },
    { code: 'KT', station: 'Kumta', arr: '02:24', dep: '02:26' },
    { code: 'KAWR', station: 'Karwar', arr: '03:20', dep: '03:22' },
    { code: 'CNO', station: 'Cancona', arr: '03:52', dep: '03:54' },
    { code: 'MAO', station: 'Madgaon', arr: '04:35', dep: '04:45' },
    { code: 'KRMI', station: 'Karmali', arr: '05:16', dep: '05:18' },
    { code: 'THVM', station: 'Thivim', arr: '05:38', dep: '05:40' },
    { code: 'KUDL', station: 'Kudal', arr: '07:12', dep: '07:14' },
    { code: 'RAJP', station: 'Rajapur Road', arr: '08:14', dep: '08:16' },
    { code: 'RN', station: 'Ratnagiri', arr: '09:10', dep: '09:15' },
    { code: 'SGR', station: 'Sangameshwar', arr: '10:24', dep: '10:26' },
    { code: 'CHI', station: 'Chiplun', arr: '11:38', dep: '11:40' },
    { code: 'KHED', station: 'Khed', arr: '12:10', dep: '12:12' },
    { code: 'ROHA', station: 'Roha', arr: '13:35', dep: '13:40' },
    { code: 'PNVL', station: 'Panvel', arr: '14:52', dep: '14:55' },
    { code: 'TNA', station: 'Thane', arr: '15:47', dep: '15:50' },
    { code: 'LTT', station: 'Lokmanya Tilak Terminus', arr: '17:05', dep: 'None' }
];

let content = fs.readFileSync('d:/react-project/train/src/data/trains.js', 'utf8');

const startIdx = content.indexOf('"16346": {');
const endIdx = content.indexOf('"16348": {', startIdx);

if (startIdx !== -1 && endIdx !== -1) {
    const newBlock = `"16346": {
    "name": "Netravati Express (TVC-LTT)",
    "route": ${JSON.stringify(schedule, null, 6).replace(/ {6}/g, '      ').replace(/ {4}\\]/g, '    ]')}
  },
  `;

    content = content.substring(0, startIdx) + newBlock + content.substring(endIdx);
    fs.writeFileSync('d:/react-project/train/src/data/trains.js', content, 'utf8');
    console.log("Successfully replaced route for 16346!");
} else {
    console.log("Could not find start or end index");
}
