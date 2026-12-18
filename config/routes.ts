export default [
  {
    path: '/user',
    layout: false,
    routes: [
      {
        path: '/user/login',
        layout: false,
        name: 'login',
        component: './user/Login',
      },
      {
        path: '/user',
        redirect: '/user/login',
      },
    ],
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: './TrangChu',
    icon: 'HomeOutlined',
  },
  {
    path: '/gioi-thieu',
    name: 'About',
    component: './TienIch/GioiThieu',
    hideInMenu: true,
  },
  {
    path: '/doan-so',
    name: 'Đoán số',
    component: './DoanSo',
    icon: 'QuestionOutlined',
  },
  {
    path: '/chess',
    name: 'Chess',
    icon: 'CrownOutlined',
    component: './Chess/chess',
  },
  {
    path: '/slot-machine',
    name: 'Slot Machine',
    icon: 'SlidersOutlined',
    component: './SlotMachine/slotMachine',
  },
  {
    path: '/keo-bua-bao',
    name: 'Kéo Búa Bao',
    icon: 'PlayCircleOutlined',
    component: './KeoBuaBao',
  },
  {
    path: '/khung-long',
    name: 'khungLong',
    icon: 'RocketOutlined',
    component: './KhungLong',
  },
  {
    path: '/flappy-bird',
    name: 'flappyBird',
    icon: 'SendOutlined',
    component: './FlappyBird',
  },
  {
    path: '/pacman',
    name: 'pacman',
    icon: 'SmileOutlined',
    component: './PacMan',
  },
  {
    path: '/notification',
    routes: [
      {
        path: '/notification/subscribe',
        exact: true,
        component: './ThongBao/Subscribe',
      },
      {
        path: '/notification/check',
        exact: true,
        component: './ThongBao/Check',
      },
      {
        path: '/notification/',
        exact: true,
        component: './ThongBao/NotifOneSignal',
      },
    ],
    layout: false,
    hideInMenu: true,
  },
  {
    path: '/index.html',
    redirect: '/dashboard',
  },
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/403',
    component: './exception/403/403Page',
    layout: false,
  },
  {
    path: '/hold-on',
    component: './exception/DangCapNhat',
    layout: false,
  },
  {
    component: './exception/404',
  },
];
