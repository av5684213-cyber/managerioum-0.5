export const TRAINING_PROGRAMS = [
  {
    id: 'fiziksel_yukleme',
    name: 'Fiziksel Yükleme',
    description: 'Dayanıklılık ve güç odaklı kondisyon kampı.',
    targetStats: ['stamina', 'power', 'speed'],
    color: 'red'
  },
  {
    id: 'teknik_driller',
    name: 'Teknik Driller',
    description: 'Pas kalitesi ve top kontrolü geliştirme.',
    targetStats: ['passing', 'control', 'vision'],
    color: 'blue'
  },
  {
    id: 'savunma_okulu',
    name: 'Savunma Okulu',
    description: 'Pozisyon alma ve markaj disiplini.',
    targetStats: ['defending', 'vision', 'power'],
    color: 'green'
  },
  {
    id: 'bitiricilik_kampi',
    name: 'Bitiricilik Kampı',
    description: 'Ceza sahası etkinliği ve şut kalitesi.',
    targetStats: ['shooting', 'control', 'speed'],
    color: 'amber'
  }
];

export const INITIAL_TEAM_NAME = 'Siyahbeyazfc';
export const STARTING_MONEY = 10_000_000;
