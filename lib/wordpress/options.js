export const cawebOptions = {
  CAWEB_FAV_ICON: ['ca_fav_ico', '/wp-content/themes/CAWeb/src/images/system/favicon.ico'],
  CAWEB_NAV_MENU_STYLE: ['ca_default_navigation_menu', 'singlelevel'],
  CAWEB_COLORSCHEME: ['ca_site_color_scheme', 'oceanside'],
  CAWEB_TITLE_DISPLAY: ['ca_default_post_title_display', false],
  CAWEB_STICKY_NAV: ['ca_sticky_navigation', false],
  CAWEB_MENU_HOME_LINK: ['ca_home_nav_link', false],
  CAWEB_DISPLAY_POSTS_DATE: ['ca_default_post_date_display', false],
  CAWEB_X_UA_COMPATIBILITY: ['ca_x_ua_compatibility', false],
  CAWEB_FRONTPAGE_SEARCH: ['ca_frontpage_search_enabled', false],
  CAWEB_CONTACT_US_PAGE: ['ca_contact_us_link', ''],
  CAWEB_GEO_LOCATOR: ['ca_geo_locator_enabled', false],
  CAWEB_UTILITY_HOME_LINK: ['ca_utility_home_icon', false],
  CAWEB_ORG_LOGO: ['header_ca_branding', '/wp-content/themes/CAWeb/src/images/system/caweb-logo.png'],
  CAWEB_ORG_LOGO_ALT_TEXT: ['header_ca_branding_alt_text', 'CAWebPublishing Logo'],
  CAWEB_GOOGLE_SEARCH_ENGINE_ID: ['ca_google_search_id', ''],
  CAWEB_GOOGLE_ANALYTICS_ID: ['ca_google_analytic_id', ''],
  CAWEB_GOOGLE_ANALYTICS4_ID: ['ca_google_analytic4_id', ''],
  CAWEB_GOOGLE_TAG_MANAGER_ID: ['ca_google_tag_manager_id', ''],
  CAWEB_GOOGLE_META_ID: ['ca_google_meta_id', ''],
  CAWEB_GOOGLE_TRANSLATE_MODE: ['ca_google_trans_enabled', 'none'],
  CAWEB_GOOGLE_TRANSLATE_PAGE: ['ca_google_trans_page', ''],
  CAWEB_GOOGLE_TRANSLATE_PAGE_NEW_WINDOW: ['ca_google_trans_page_new_window', true],
  CAWEB_GOOGLE_TRANSLATE_ICON: ['ca_google_trans_icon', 'globe'],
  CAWEB_PRIVATE_REPO: ['caweb_private_theme_enabled', false],
  CAWEB_GIT_USER: ['caweb_username', 'CAWebPublishing'],
  CAWEB_ACCESS_TOKEN: ['caweb_password', ''],
};

// Keep the numbered utility-link settings aligned without repeating their mappings.
for (let index = 1; index <= 3; index += 1) {
  cawebOptions[`CAWEB_UTILITY_LINK${index}_ENABLED`] = [`ca_utility_link_${index}_enable`, false];
  cawebOptions[`CAWEB_UTILITY_LINK${index}_LABEL`] = [`ca_utility_link_${index}_name`, ''];
  cawebOptions[`CAWEB_UTILITY_LINK${index}_URL`] = [`ca_utility_link_${index}`, ''];
  cawebOptions[`CAWEB_UTILITY_LINK${index}_NEW_WINDOW`] = [`ca_utility_link_${index}_new_window`, false];
}

export const diviOptions = {
  et_divi: {
    ET_DYNAMIC_MODULE: ['divi_dynamic_module_framework', 'on'],
    ET_DYNAMIC_CSS: ['divi_dynamic_css', 'on'],
    ET_CRITICAL_CSS: ['divi_critical_css', 'on'],
    ET_DYNAMIC_JS: ['divi_dynamic_js_libraries', 'on'],
    ET_CLASSIC_EDITOR: ['et_enable_classic_editor', 'on'],
    ET_STATIC_CSS_GENERATION: ['et_pb_static_css_file', 'on'],
    ET_PRODUCT_TOUR: ['et_pb_product_tour_global', 'off'],
  },
  et_bfb_settings: {
    ET_NEW_BUILDER_EXPERIENCE: ['enable_bfb', 'off'],
    ET_OUTPUT_STYLES_INLINE: ['et_pb_css_in_footer', 'off'],
  },
  et_automatic_updates_options: {
    ET_USERNAME: ['username', ''],
    ET_API_KEY: ['api_key', ''],
  },
};
