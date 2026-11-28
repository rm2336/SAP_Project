//https://www.xjavascript.com/blog/react-typescript-navbar/#google_vignette

import React from 'react';

// Defines the navbar type
type NavbarProps = {
    links: { label: string, url: string }[];
    }

const Navbar: React.FC<NavbarProps> = ({ links }) => {
    return (
        <nav>
            <ul>
                {links.map((link, index) => (
                    <li key={index}>
                        <a href={link.url}>{link.text}</a>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

export default Navbar;