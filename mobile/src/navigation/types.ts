import type { NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Sites: undefined;
  Alerts: undefined;
  Account: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  SiteDetails: { siteId: string; siteName?: string };
  History: { siteId: string; siteName?: string };
};
