import type { ExternalPluginConfig } from '@windy/interfaces';

const config: ExternalPluginConfig = {
    name: 'windy-plugin-mjo',
    version: '1.1.1',
    icon: '🌀',
    title: 'MJO phase & forecast',
    description:
        'Madden-Julian Oscillation: interactive Wheeler-Hendon RMM phase diagram, current MJO ' +
        'position on the map, and GEFS (31-member) and ECMWF (50-member) ensemble forecasts ' +
        'up to 15 days.',
    author: 'Kauswai',
    repository: 'https://github.com/Kauswai/MJO',
    desktopUI: 'rhpane',
    desktopWidth: 440,
    mobileUI: 'fullscreen',
    routerPath: '/mjo-phase',
    private: false,
};

export default config;
