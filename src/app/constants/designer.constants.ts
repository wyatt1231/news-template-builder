import { IDatasetGroup } from '@interfaces/designer.interface';

export const DESIGNER_DEFAULTS = {
    canvas: { width: 1366, height: 768 },
    shape: { fill: '#777', stroke: '#000', strokeWidth: 1, borderRadius: 0 },
    text: { fontFamily: 'Arial', fontSize: 16, color: '#000000', lineHeight: 1.2 },
};

export const SAMPLE_DATASETS: IDatasetGroup[] = [
    {
        name: 'RAPPLER NEWS',
        expanded: true,
        datasets: [
            { name: 'Couple in...', value: 'Couple in P5B investment scam falls in Occidental Mindoro' },
            { name: 'Manza advances...', value: 'Manza advances to the Grand Finals of Season 7 | PGT 2025' },
            {
                name: 'Filipinos in Isr...',
                value: 'Filipino in Israel in ‘critical’ condition after missile salvo from Iran',
            },
        ],
    },
    {
        name: 'ESPN',
        expanded: true,
        datasets: [
            {
                name: 'NBA offseas...',
                value: 'NBA offseason 2025: How the Bane trade impacts Durant saga, draft drama',
            },
            {
                name: 'NBA Trade gra...',
                value: 'NBA trade grades 2025-26: Breaking down the most impactful offseason deals',
            },
            { name: 'Sources: Dur...', value: 'Sources: Durant prefers to land with Heat, Spurs or Rockets' },
        ],
    },
    {
        name: 'SPORTS INQUIRER',
        expanded: true,
        datasets: [
            { name: '', value: 'Duplantis raises his pole vault world record to 6.28m' },
            { name: 'NBA Finals Game 5', value: 'NBA Finals: Jalen Williams’ resilience helps Thunder regain footing' },
            {
                name: 'Caruso Leading',
                value: 'NBA Finals: Not Batman but Alex Caruso is leading Thunder in his own way',
            },
        ],
    },
];

export const SAMPLE_IMAGES: string[] = [
    `https://cdn.filestackcontent.com/6iT8KNFTx2oZMY1YalBb`,
    `https://cdn.filestackcontent.com/kOGmiQI6TOW3X56zrmRI`,
    `https://cdn.filestackcontent.com/1ThUyr1IRCe38OkpBPgA`,
    `https://cdn.filestackcontent.com/dx7GAAXQnuEcNNWiPFt6`,
    `https://n-compass-filestack.s3.amazonaws.com/tFLSvfemSZadnHga2L2N_BG.png`,
    `https://n-compass-filestack.s3.amazonaws.com/mTJEbjIRR9a6PtpHd3VN_kkk.jpg`,
    `https://n-compass-filestack.s3.amazonaws.com/JBiFO5VPTYqnBYkhQ7Dn_Bottom%20Border.png`,
    `https://n-compass-filestack.s3.amazonaws.com/IIhqQ2LuSWv8a8NXX5Wf_Top%20Border.png`,
    `https://n-compass-filestack.s3.amazonaws.com/sJu7XYXkRbCNA1gL7eh3_Tan%20Box.png`,
    `https://n-compass-filestack.s3.amazonaws.com/9VfGpUYTtOVVovOCnSvA_Balloons.png`,
    `https://n-compass-filestack.s3.amazonaws.com/O03HowGARZ6Gzstvu04C_Yellow%20Star.png`,
    'https://i.imgur.com/Kxv5ilA.jpeg',
    'https://i.imgur.com/pBzMtMG.jpeg',
    'https://i.imgur.com/azvZQi0.png',
    'https://i.imgur.com/zS6rCPj.jpeg',
    'https://i.imgur.com/F2X7tHS.png',
    'https://i.imgur.com/PY3bzVX.jpeg',
];

export const SAMPLE_VIDEOS: string[] = [
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    'https://videocdn.cdnpk.net/videos/8975609a-1fdc-599f-8c46-a46fafdf9a76/horizontal/previews/watermarked/small.mp4',
    'https://videocdn.cdnpk.net/videos/c7267311-226a-5eef-b1ba-38e69d58de1c/horizontal/previews/watermarked/large.mp4',
    'https://videocdn.cdnpk.net/videos/07c923ac-cae4-4585-ad9b-243294a35d94/horizontal/previews/watermarked/large.mp4',
];

export const SAMPLE_FONTS: string[] = [
    'Arial',
    'Verdana',
    'Times New Roman',
    'Roboto',
    'Open Sans',
    'Lato',
    'Montserrat',
    'Raleway',
    'Playfair Display',
    'Ubuntu',
    'Oswald',
    'Cabin',
    'Quicksand',
    'Source Sans Pro',
    'Merriweather',
    'Nunito',
    'PT Sans',
    'Work Sans',
    'Fira Sans',
    'Rubik',
    'Manrope',
    'Poppins',
];

// export const SAMPLE_ARTICLE_RSS_LINKS: string[] = [
//     `https://www.bkreader.com/rss`,
//     `https://www.thewaynecountynews.com/feed.atom`,
//     `https://www.adn.com/arc/outboundfeeds/collections/?col=HBFYMLBNG5GL7PQ4P6HWNBVOTI`,
//     `https://svinews.com/category/tv-screen-news/feed/`,
//     `https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml`,
//     `https://feeds.arstechnica.com/arstechnica/index`,
//     `https://www.wintersetmadisonian.com/category/sports/feed`,
// ];
