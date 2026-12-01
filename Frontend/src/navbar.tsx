//https://www.xjavascript.com/blog/react-typescript-navbar/#google_vignette

import React from 'react';
import { Link } from 'react-router'

// Defines the navbar type
type NavbarProps = {
    links: { label: string, to: string }[];
    }

const Navbar: React.FC<NavbarProps> = ({ links }) => {
    return (
        <nav>
            <ul>
                {links.map((link, index) => (
                    <li key={index}>
                        <Link to={link.to}>{link.label}</Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

export default Navbar;