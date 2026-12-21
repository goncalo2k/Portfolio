import { LuGithub } from "react-icons/lu";
import type { Project } from "../types/project";
import { LiaBrushSolid } from "react-icons/lia";
import { GiSteampunkGoggles } from "react-icons/gi";

export const projects: Project[] = [
    {
        id: "gitdash",
        name: "gitdash",
        url: "https://gitdash.goncalo2k.com",
        codeUrl: "https://github.com/goncalo2k/ads-iscte-frontend/",
        image: LuGithub,
        description:
            "A GitHub analytics dashboard that summarises repository activity and contributor stats.",
        technologies: ['Next.js', 'NestJS', 'Redis', 'Github API', 'JWT-based Authentication', 'Cloudflare Workers', 'Render']
    },
    {
        id: "portofolio",
        name: "This portfolio",
        url: "https://goncalo2k.com",
        codeUrl: "https://github.com/goncalo2k/Portfolio",
        image: GiSteampunkGoggles,
        description:
            "This page: a 3D Canon AT-1 intro, live Spotify status and my film photos.",
        technologies: ['React', 'react-three-fiber', 'Vite', 'Sass', 'Spotify API', 'Cloudflare Workers']
    },
    {
        id: "image-gallery",
        name: "Image gallery",
        url: "https://image-gallery.goncalo2k.com/images",
        codeUrl: "https://github.com/goncalo2k/image-gallery",
        description:
            "The API behind the photos on this page: images in R2, metadata in D1, served by a Worker.",
        technologies: ['Cloudflare Workers', 'R2', 'D1']
    },
    {
        id: "g2k-styles",
        name: "G2K Styles",
        url: "https://www.npmjs.com/package/@goncalo2k/g2k-styles",
        codeUrl: "https://github.com/goncalo2k/g2k-styles",
        image: LiaBrushSolid,
        description:
            "My small Sass package on npm that gives new projects a head start.",
        technologies: ['Sass']
    },
];