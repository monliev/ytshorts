"use client";

import { useState, useEffect } from "react";
import { listDirectories } from "@/actions/fs";

interface FolderPickerProps {
    onSelect: (path: string) => void;
    onClose: () => void;
    initialPath?: string;
}

export default function FolderPicker({ onSelect, onClose, initialPath }: FolderPickerProps) {
    const [currentPath, setCurrentPath] = useState(initialPath || "/Users");
    const [dirs, setDirs] = useState<any[]>([]);
    const [parentPath, setParentPath] = useState("");
    const [loading, setLoading] = useState(true);

    const fetchDirs = async (path: string) => {
        setLoading(true);
        const res = await listDirectories(path);
        if (res.success) {
            setDirs(res.directories || []);
            setCurrentPath(res.currentPath || "");
            setParentPath(res.parentPath || "");
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchDirs(currentPath);
    }, []);

    return (
        <div className="picker-overlay">
            <div className="picker-modal">
                <div className="picker-header">
                    <h3>Pilih Folder</h3>
                    <button className="close-btn" onClick={onClose}>&times;</button>
                </div>

                <div className="path-bar">
                    <button onClick={() => fetchDirs(parentPath)} disabled={currentPath === parentPath}>..</button>
                    <span>{currentPath}</span>
                </div>

                <div className="dir-list">
                    {loading ? <p>Loading...</p> : (
                        dirs.map(d => (
                            <div key={d.path} className="dir-item" onClick={() => fetchDirs(d.path)}>
                                📁 {d.name}
                            </div>
                        ))
                    )}
                </div>

                <div className="picker-footer">
                    <button className="primary" onClick={() => onSelect(currentPath)}>Pilih Folder Ini</button>
                </div>
            </div>

            <style jsx>{`
        .picker-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0,0,0,0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }
        .picker-modal {
          background: white;
          width: 90%;
          max-width: 500px;
          border-radius: 1rem;
          padding: 1.5rem;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
          color: #1e293b;
        }
        .picker-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
        }
        .close-btn {
          background: none;
          border: none;
          font-size: 1.5rem;
          cursor: pointer;
          color: #64748b;
        }
        .path-bar {
          background: #f1f5f9;
          padding: 0.5rem;
          border-radius: 0.5rem;
          font-size: 0.8rem;
          margin-bottom: 1rem;
          display: flex;
          gap: 0.5rem;
          align-items: center;
          overflow-x: auto;
        }
        .dir-list {
          height: 300px;
          overflow-y: auto;
          border: 1px solid #e2e8f0;
          border-radius: 0.5rem;
          margin-bottom: 1rem;
        }
        .dir-item {
          padding: 0.75rem;
          border-bottom: 1px solid #f1f5f9;
          cursor: pointer;
          transition: background 0.2s;
          font-size: 0.9rem;
        }
        .dir-item:hover {
          background: #f8fafc;
        }
        .picker-footer {
          display: flex;
          justify-content: flex-end;
        }
      `}</style>
        </div>
    );
}
