import { NativeTabs } from "expo-router/native-tabs";

import { usePlatformTabsOptions } from "@/components/native";
import { useLanguage } from "@/lib/i18n";
import { accent, accentTint, tabs } from "@/lib/tabs";
import { useAppColorScheme } from "@/lib/theme";

export default function TabsLayout() {
  const { t } = useLanguage();
  const scheme = useAppColorScheme();
  const options = usePlatformTabsOptions();
  return (
    <NativeTabs {...options} tintColor={accent[scheme]} indicatorColor={accentTint[scheme]} labelVisibilityMode="labeled">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md} />
          <NativeTabs.Trigger.Label>{t(tab.title)}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
