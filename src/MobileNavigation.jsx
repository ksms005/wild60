import React,{useEffect,useRef,useState} from 'react';
import {LayoutDashboard,ClipboardCheck,Flame,ListTodo,Menu,X,LogOut} from 'lucide-react';
import WildSidebar from './WildSidebar';
import {wbcoLogo} from './logo';

const shortcuts=[
  ['dashboard','Home',LayoutDashboard],
  ['mywork','My Work',ClipboardCheck],
  ['meetingPicker','Meetings',Flame],
  ['todos','To-Dos',ListTodo],
];
const isActive=(id,tab)=>id==='meetingPicker'?['meetingPicker','meeting','wild1'].includes(tab):id===tab;

export default function MobileNavigation({company,tab,onNavigate,canViewAudit,canManageTeam,onSignOut}){
  const dialog=useRef(null);
  const closeButton=useRef(null);
  const [open,setOpen]=useState(false);
  const opener=useRef(null);
  const openMenu=e=>{
    opener.current=e.currentTarget;
    if(dialog.current&&!dialog.current.open){
      dialog.current.showModal();
      setOpen(true);
      closeButton.current?.focus();
    }
  };
  const closeMenu=()=>dialog.current?.close();
  const navigate=id=>{
    closeMenu();
    onNavigate(id);
  };
  useEffect(()=>{
    const media=window.matchMedia('(max-width: 1100px)');
    const resize=()=>{if(!media.matches)dialog.current?.close()};
    media.addEventListener('change',resize);
    return()=>media.removeEventListener('change',resize);
  },[]);
  useEffect(()=>{
    if(window.matchMedia('(max-width: 1100px)').matches)window.scrollTo({top:0,behavior:'instant'});
  },[tab]);
  const moreActive=!shortcuts.some(([id])=>isActive(id,tab));
  return <>
    <div className="mobileTopbar">
      <div className="mobileBrand">
        <img src={wbcoLogo} alt="" />
        <div><span>WILD60™</span><strong>{company.name}</strong></div>
      </div>
      <button className="mobileTopMenu" type="button" aria-label="Open navigation menu" aria-expanded={open} aria-controls="mobile-navigation-menu" onClick={openMenu}><Menu size={22}/></button>
    </div>
    <nav className="mobileTabBar" aria-label="Quick navigation">
      {shortcuts.map(([id,label,Icon])=><button key={id} type="button" className={isActive(id,tab)?'active':''} aria-current={isActive(id,tab)?'page':undefined} onClick={()=>navigate(id)}><Icon size={22} aria-hidden="true"/><span>{label}</span></button>)}
      <button type="button" className={moreActive||open?'active':''} aria-expanded={open} aria-controls="mobile-navigation-menu" onClick={openMenu}><Menu size={22} aria-hidden="true"/><span>More</span></button>
    </nav>
    <dialog id="mobile-navigation-menu" className="mobileMenuDialog" aria-labelledby="mobile-menu-title" ref={dialog}
      onClose={()=>{setOpen(false);opener.current?.focus()}}
      onClick={e=>{if(e.target===dialog.current)closeMenu()}}>
      <div className="mobileMenuSurface">
        <div className="mobileMenuHeader">
          <div><span>WILD60™</span><h2 id="mobile-menu-title">Menu</h2><p>{company.name}</p></div>
          <button ref={closeButton} type="button" aria-label="Close navigation menu" onClick={closeMenu}><X size={23}/></button>
        </div>
        <WildSidebar tab={tab} onNavigate={navigate} canViewAudit={canViewAudit} canManageTeam={canManageTeam}/>
        <button type="button" className="mobileMenuSignOut" onClick={()=>{closeMenu();onSignOut()}}><LogOut size={18}/> Sign out</button>
      </div>
    </dialog>
  </>;
}
