import React, { useState } from 'react';
import { BookOpen, User, LogOut, Users, PlusCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useStudy } from '../../contexts/StudyContext';

interface HeaderProps {
  onOpenAuth: () => void;
  onGoHome: () => void;
  onOpenUpload: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenAuth, onGoHome, onOpenUpload }) => {
  const { currentUser, isAuthenticated, logout, loginAsDemo, switchUser, availableUsers } = useAuth();
  const { activeDocument, selectDocument } = useStudy();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleLogoClick = () => {
    selectDocument(null);
    onGoHome();
  };

  return (
    <header id="app-header" className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-stone-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <div className="flex items-center space-x-3 cursor-pointer" onClick={handleLogoClick}>
          <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center font-semibold">
            <BookOpen className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-lg font-bold tracking-tight text-slate-900">StudyHub AI</span>
              <span className="hidden sm:inline-block px-2 py-0.5 text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 rounded">
                MVP
              </span>
            </div>
            <p className="text-xs text-slate-500 hidden md:block">Personal Study & Quiz Assistant</p>
          </div>
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center space-x-3">
          {isAuthenticated ? (
            <>
              {activeDocument && (
                <button
                  id="header-nav-dashboard-btn"
                  onClick={() => selectDocument(null)}
                  className="hidden sm:inline-flex items-center px-3 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-stone-100 rounded-md transition-colors"
                >
                  Dashboard
                </button>
              )}

              <button
                id="header-upload-btn"
                onClick={onOpenUpload}
                className="inline-flex items-center px-3.5 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-md transition-colors shadow-xs"
              >
                <PlusCircle className="w-4 h-4 mr-1.5" />
                <span className="hidden xs:inline">Upload</span> Material
              </button>

              {/* User Profile Menu */}
              <div className="relative">
                <button
                  id="header-user-menu-btn"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className="flex items-center space-x-2 p-1.5 rounded-lg border border-stone-200 hover:bg-stone-50 transition-colors text-left"
                >
                  <div className="w-8 h-8 rounded-full bg-slate-100 border border-stone-300 flex items-center justify-center text-slate-700 text-sm font-semibold">
                    {currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : 'U'}
                  </div>
                  <div className="hidden lg:block text-xs pr-1">
                    <p className="font-medium text-slate-900 truncate max-w-[120px]">{currentUser?.name}</p>
                    <p className="text-slate-500 truncate max-w-[120px]">{currentUser?.email}</p>
                  </div>
                </button>

                {showUserMenu && (
                  <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-stone-200 py-2 z-50">
                    <div className="px-4 py-2 border-b border-stone-100">
                      <p className="text-xs text-slate-400 uppercase tracking-wider font-semibold">Signed in as</p>
                      <p className="text-sm font-semibold text-slate-900 truncate">{currentUser?.name}</p>
                      <p className="text-xs text-slate-500 truncate">{currentUser?.email}</p>
                    </div>

                    {availableUsers.length > 1 && (
                      <div className="px-4 py-2 border-b border-stone-100">
                        <p className="text-xs text-slate-400 font-semibold mb-1 flex items-center">
                          <Users className="w-3.5 h-3.5 mr-1" /> Switch Student Profile
                        </p>
                        <div className="space-y-1">
                          {availableUsers.map(u => (
                            <button
                              key={u.id}
                              onClick={() => {
                                switchUser(u);
                                setShowUserMenu(false);
                              }}
                              className={`w-full text-left px-2 py-1 text-xs rounded transition-colors flex items-center justify-between ${
                                u.id === currentUser?.id ? 'bg-blue-50 text-blue-700 font-medium' : 'text-slate-700 hover:bg-stone-100'
                              }`}
                            >
                              <span className="truncate">{u.name}</span>
                              {u.id === currentUser?.id && <span className="text-[10px] text-blue-600">Active</span>}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-1">
                      <button
                        id="header-logout-btn"
                        onClick={() => {
                          logout();
                          setShowUserMenu(false);
                        }}
                        className="w-full px-4 py-2 text-left text-sm text-rose-700 hover:bg-rose-50 flex items-center transition-colors"
                      >
                        <LogOut className="w-4 h-4 mr-2 text-rose-500" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center space-x-2">
              <button
                id="header-demo-login-btn"
                onClick={loginAsDemo}
                className="inline-flex items-center px-3 py-2 text-xs font-medium text-slate-700 bg-stone-100 hover:bg-stone-200 rounded-md transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 mr-1 text-amber-600" />
                Demo Account
              </button>
              <button
                id="header-signin-btn"
                onClick={onOpenAuth}
                className="inline-flex items-center px-4 py-2 text-sm font-medium bg-slate-900 hover:bg-slate-800 text-white rounded-md transition-colors"
              >
                <User className="w-4 h-4 mr-1.5" />
                Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
