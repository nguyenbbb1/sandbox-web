import { defineConfig } from 'umi';
import defaultSettings from './defaultSettings';
import routes from './routes';

const isGhPages = process.env.DEPLOY_TARGET === 'gh-pages';

export default defineConfig({
  base: isGhPages ? '/sandbox-web/' : '/',
  publicPath: isGhPages ? '/sandbox-web/' : '/',
  history: isGhPages ? { type: 'hash' } : { type: 'browser' },
  hash: true,
  antd: {},
  dva: {
    hmr: true,
  },
  layout: {
    locale: true,
    siderWidth: 220,
    ...defaultSettings,
  },
  locale: {
    default: 'vi-VN',
    antd: true,
    baseNavigator: false,
  },
  dynamicImport: {
    loading: '@ant-design/pro-layout/es/PageLoading',
  },
  targets: {
    ie: 11,
  },
  routes,
  theme: {
    'primary-color': defaultSettings.primaryColor,
    'border-radius-base': defaultSettings.borderRadiusBase,
  },
  title: false,
  ignoreMomentLocale: true,
  manifest: {
    basePath: '/',
  },
  fastRefresh: {},
  nodeModulesTransform: {
    type: 'none',
  },
  webpack5: {},
  define: {
    APP_CONFIG_IP_ROOT: 'http://localhost:8000/',
    APP_CONFIG_ONE_SIGNAL_ID: '',
    APP_CONFIG_SENTRY_DSN: '',
    APP_CONFIG_KEYCLOAK_AUTHORITY: '',
    APP_CONFIG_PREFIX_OF_KEYCLOAK_CLIENT_ID: '',
    APP_CONFIG_APP_VERSION: '1.0.0',
    APP_CONFIG_CO_QUAN_CHU_QUAN: 'WEB SANDBOX',
    APP_CONFIG_TEN_TRUONG: 'Web Sandbox',
    APP_CONFIG_TIEN_TO_TRUONG: 'Sandbox',
    APP_CONFIG_TEN_TRUONG_VIET_TAT_TIENG_ANH: 'SANDBOX',
    APP_CONFIG_PRIMARY_COLOR: '#CC0D00',
    APP_CONFIG_URL_LANDING: '/',
    APP_CONFIG_URL_CONNECT: '/',
    APP_CONFIG_URL_CAN_BO: '/',
    APP_CONFIG_URL_DAO_TAO: '/',
    APP_CONFIG_URL_NHAN_SU: '/',
    APP_CONFIG_URL_TAI_CHINH: '/',
    APP_CONFIG_URL_CTSV: '/',
    APP_CONFIG_URL_QLKH: '/',
    APP_CONFIG_URL_VPS: '/',
    APP_CONFIG_URL_KHAO_THI: '/',
    APP_CONFIG_URL_CORE: '/',
    APP_CONFIG_URL_CSVC: '/',
    APP_CONFIG_URL_THU_VIEN: '/',
    APP_CONFIG_URL_QLVB: '/',
    APP_CONFIG_TITLE_LANDING: 'Landing',
    APP_CONFIG_TITLE_CONNECT: 'Connect',
    APP_CONFIG_TITLE_CAN_BO: 'Cán bộ',
    APP_CONFIG_TITLE_DAO_TAO: 'Đào tạo',
    APP_CONFIG_TITLE_NHAN_SU: 'Nhân sự',
    APP_CONFIG_TITLE_TAI_CHINH: 'Tài chính',
    APP_CONFIG_TITLE_CTSV: 'CTSV',
    APP_CONFIG_TITLE_QLKH: 'QLKH',
    APP_CONFIG_TITLE_VPS: 'VPS',
    APP_CONFIG_TITLE_KHAO_THI: 'Khảo thí',
    APP_CONFIG_TITLE_CORE: 'Core',
    APP_CONFIG_TITLE_CSVC: 'CSVC',
    APP_CONFIG_TITLE_THU_VIEN: 'Thư viện',
    APP_CONFIG_TITLE_QLVB: 'QLVB',
  },
});
