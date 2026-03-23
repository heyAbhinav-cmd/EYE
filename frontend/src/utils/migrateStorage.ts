export const migrateStorageKeys = () => {
  const migrations: Record<string, string> = {
    'ts_jwt': 'eye_jwt',
    'ts_theme': 'eye_theme',
    'ts_mock_enabled': 'eye_mock_enabled',
    'ts_org_config': 'eye_org_config',
    'ts_llm_config': 'eye_llm_config',
    'ts_nerd_api_key': 'eye_nerd_api_key',
    'ts_alert_thresholds': 'eye_alert_thresholds',
    'ts_integrations': 'eye_integrations',
    'ts_display_name': 'eye_display_name',
    'ts_avatar': 'eye_avatar',
    'ts_language': 'eye_language',
    'ts_notif_critical': 'eye_notif_critical',
    'ts_notif_reports': 'eye_notif_reports',
    'ts_alert_counter': 'eye_alert_counter',
    'ts_inc_counter': 'eye_inc_counter',
    'ts_drp_alerted_ids': 'eye_drp_alerted_ids',
    'ts_report_counter': 'eye_report_counter',
  };

  Object.entries(migrations).forEach(([oldKey, newKey]) => {
    const value = localStorage.getItem(oldKey);
    if (value !== null) {
      localStorage.setItem(newKey, value);
      localStorage.removeItem(oldKey);
    }
  });
};
