import { Settings as LayoutSettings } from '@ant-design/pro-layout';

const Settings: LayoutSettings & {
  pwa?: boolean;
  logo?: string;
  borderRadiusBase?: string;
} = {
  navTheme: 'light',
  primaryColor: '#CC0D00',
  borderRadiusBase: '2px',
  layout: 'mix',
  contentWidth: 'Fluid',
  fixedHeader: false,
  fixSiderbar: true,
  colorWeak: false,
  title: 'WEB SANDBOX',
  pwa: false,
  logo: './favicon.svg',
  iconfontUrl: '',
  headerTheme: 'light',
  headerHeight: 60,
  siderWidth: 220,
};

export default Settings;
