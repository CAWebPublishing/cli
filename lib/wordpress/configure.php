<?php

require_once ABSPATH . 'wp-admin/includes/file.php';
require_once ABSPATH . 'wp-admin/includes/theme.php';
require_once ABSPATH . 'wp-admin/includes/plugin.php';
require_once ABSPATH . 'wp-admin/includes/class-wp-upgrader.php';

if (!wp_get_theme('CAWeb')->exists()) {
    WP_CLI::error('The CAWeb theme is not installed.');
}

switch_theme('CAWeb');
if (get_stylesheet() !== 'CAWeb') {
    WP_CLI::error('Unable to activate the CAWeb theme.');
}

$defaultThemes = [
    'twentyten', 'twentyeleven', 'twentytwelve', 'twentythirteen',
    'twentyfourteen', 'twentyfifteen', 'twentysixteen', 'twentyseventeen',
    'twentynineteen', 'twentytwenty', 'twentytwentyone', 'twentytwentytwo',
    'twentytwentythree', 'twentytwentyfour', 'twentytwentyfive',
];
foreach ($defaultThemes as $theme) {
    if (wp_get_theme($theme)->exists()) {
        $result = delete_theme($theme);
        if (is_wp_error($result) || $result === false) {
            WP_CLI::error("Unable to delete the default theme: $theme");
        }
    }
}

$username = defined('ET_USERNAME') ? ET_USERNAME : '';
$apiKey = defined('ET_API_KEY') ? ET_API_KEY : '';
if (!$username || !$apiKey) {
    WP_CLI::error('Elegant Themes credentials are missing from the WordPress configuration.');
}

foreach (['Divi' => 'theme', 'divi-builder' => 'plugin'] as $product => $kind) {
    $installed = $kind === 'theme'
        ? wp_get_theme('Divi')->exists()
        : file_exists(WP_PLUGIN_DIR . '/divi-builder/divi-builder.php');
    if ($installed) {
        continue;
    }
    $query = http_build_query([
        'api_update' => '1',
        'theme' => $product,
        'api_key' => $apiKey,
        'username' => $username,
    ], '', '&', PHP_QUERY_RFC3986);
    $archive = download_url('https://www.elegantthemes.com/api/api_downloads.php?' . $query);
    if (is_wp_error($archive)) {
        WP_CLI::error("Unable to download $product from Elegant Themes.");
    }
    try {
        $skin = new Automatic_Upgrader_Skin();
        $upgrader = $kind === 'theme' ? new Theme_Upgrader($skin) : new Plugin_Upgrader($skin);
        $result = $upgrader->install($archive);
    } finally {
        unlink($archive);
    }
    if (is_wp_error($result) || $result !== true) {
        WP_CLI::error("Unable to install $product.");
    }
}

foreach ($cawebOptions as $constant => [$option, $default]) {
    update_option($option, defined($constant) ? constant($constant) : $default);
}
foreach ($diviOptions as $group => $options) {
    $existing = get_option($group, []);
    if (!is_array($existing)) {
        WP_CLI::error("Invalid existing Divi option group: $group");
    }
    foreach ($options as $constant => [$option, $default]) {
        $existing[$option] = defined($constant) ? constant($constant) : $default;
    }
    update_option($group, $existing);
}

$permalink = defined('WP_PERMALINK') ? WP_PERMALINK : '/%year%/%monthnum%/%postname%/';
global $wp_rewrite;
$wp_rewrite->set_permalink_structure($permalink);
$wp_rewrite->flush_rules(true);

WP_CLI::success('CAWeb and Divi configuration complete.');
