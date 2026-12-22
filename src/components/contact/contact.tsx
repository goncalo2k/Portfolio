import { contactsData } from '../../data/contacts';
import './contact.scss';

const email = contactsData.find((c) => c.type === 'email')?.value;
const location = contactsData.find((c) => c.type === 'location')?.value;

export default function Contact() {
    return (
        <footer id='contact' className='contact'>
            <div className='wrap'>
                <h2>Get in touch</h2>
                <p>Happy to discuss platforms, system architecture and anything related to racing, photography or CS!</p>
                {email && <a className='contact__mail' href={`mailto:${email}`}>{email}</a>}
                <ul className='contact__links'>
                    <li><a href='https://github.com/goncalo2k' target='_blank' rel='noreferrer'>GitHub</a></li>
                    <li><a href='https://www.linkedin.com/in/goncalogmiranda/' target='_blank' rel='noreferrer'>LinkedIn</a></li>
                    <li><a href='https://www.npmjs.com/package/@goncalo2k/g2k-styles' target='_blank' rel='noreferrer'>npm</a></li>
                </ul>
                <div className='contact__fine'>
                    <span>{location}</span>
                    <span>© {new Date().getFullYear()} Gonçalo Miranda</span>
                </div>
            </div>
        </footer>
    );
}
