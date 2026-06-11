import { useNavigate } from 'react-router-dom';
import { auth } from '../config/firebaseClient';
import { signOut } from 'firebase/auth';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
    const { currentUser } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await signOut(auth);
            navigate('/login');
        } catch (error) {
            console.error('Error al cerrar sesión', error);
        }
    };

    return (
        <nav className="bg-indigo-600 shadow-md">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16 items-center">
                    <div className="flex-shrink-0">
                        <span className="text-white font-bold text-xl">Gestión TI</span>
                    </div>

                    <div className="flex items-center gap-4">
                        <span className="text-indigo-100 text-sm hidden md:block">
                            {currentUser?.email} ({currentUser?.role})
                        </span>
                        <button
                            onClick={handleLogout}
                            className="bg-indigo-500 hover:bg-indigo-700 text-white px-3 py-2 rounded-md text-sm font-medium transition-colors"
                        >
                            Cerrar Sesión
                        </button>
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;