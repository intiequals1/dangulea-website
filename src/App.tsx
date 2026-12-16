import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'
import Person from './pages/Person'
import Projekte from './pages/Projekte'
import News from './pages/News'
import NewsArticle from './pages/NewsArticle'
import AktuelleThemen from './pages/AktuelleThemen'
import Ressourcen from './pages/Ressourcen'
import KIMethoden from './pages/KIMethoden'
import ChatGPTArchiv from './pages/ChatGPTArchiv'
import Wissensinfrastruktur from './pages/Wissensinfrastruktur'
import VomDialogZurWerkzeugarbeit from './pages/VomDialogZurWerkzeugarbeit'
import Impressum from './pages/Impressum'
import Intern from './pages/Intern'
import './styles/global.css'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/person" element={<Person />} />
        <Route path="/projekte" element={<Projekte />} />
        <Route path="/news" element={<News />} />
        <Route path="/news/:date/:number/" element={<NewsArticle />} />
        <Route path="/aktuelle-themen" element={<AktuelleThemen />} />
        <Route path="/ressourcen" element={<Ressourcen />} />
        <Route path="/ressourcen/ki-methoden.html" element={<KIMethoden />} />
        <Route path="/ressourcen/chatgpt-gespraech-als-html" element={<ChatGPTArchiv />} />
        <Route path="/ressourcen/chatgpt-gespraech-als-html.html" element={<ChatGPTArchiv />} />
        <Route path="/ressourcen/wissensinfrastruktur" element={<Wissensinfrastruktur />} />
        <Route path="/ressourcen/vom-dialog-zur-werkzeugarbeit" element={<VomDialogZurWerkzeugarbeit />} />
        <Route path="/impressum" element={<Impressum />} />
        <Route path="/intern" element={<Intern />} />
      </Routes>
    </Layout>
  )
}
