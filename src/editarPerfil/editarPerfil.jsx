
import logo from '../assets/logo.svg';
import { useState, useEffect } from 'react';
import profile from '../assets/profile.svg';
import { editarPerfilStyles } from './editarPerfilStyles';
import Aside from '../components/aside/aside';
import api, { apiPort } from '../../services/services';
import { jwtDecode } from 'jwt-decode';

export default function EditarPerfil() {

    const [fotoPerfil, setFotoPerfil] = useState(profile);

    const [usuario, setUsuario] = useState(null);
    const [nome, setNome] = useState('');
    const [email, setEmail] = useState('');
    const [telefone, setTelefone] = useState('');
    const [departamento, setDepartamento] = useState('');
    const [arquivoFoto, setArquivoFoto] = useState(null);
    const [salvando, setSalvando] = useState(false);

    function pegarIdUsuario() {
        try {
            return jwtDecode(localStorage.getItem('token')).jti;
        } catch {
            return null;
        }
    }

    async function buscarUsuario() {
        const idUsuario = pegarIdUsuario();

        if (!idUsuario) throw new Error('sem-login');

        const response = await api.get(`/Usuario/${idUsuario}`);
        const u = response.data;

        if (!u) return null;

        return {
            id: u.idUsuario,
            nome: u.nome ?? '',
            email: u.email ?? '',
            telefone: u.telefone ?? '',
            departamento: u.idDepartamentoNavigation?.nome ?? '',
            foto: u.imagem
                ? `https://localhost:${apiPort}/imagens/${u.imagem}`
                : profile,
        };
    }

    function preencherCampos(dados) {
        setNome(dados.nome);
        setEmail(dados.email);
        setTelefone(dados.telefone);
        setDepartamento(dados.departamento);
        setFotoPerfil(dados.foto);
        setArquivoFoto(null);
    }

    useEffect(() => {
        async function carregar() {
            try {
                const dados = await buscarUsuario();

                if (!dados) return;

                setUsuario(dados);
                preencherCampos(dados);
            } catch (error) {
                console.error('Erro ao carregar perfil:', error);
                alert('Não foi possível carregar os dados do perfil. ');
            }
        }

        carregar();
    }, []);

    function cancelar() {
        if (usuario) preencherCampos(usuario);
    }

    
    async function salvar() {
        if (!usuario) return;

        if (!nome.trim() || !email.trim()) {
            alert('Nome e e-mail são obrigatórios.');
            return;
        }

        try {
            setSalvando(true);

            const formData = new FormData();
            formData.append('Nome', nome.trim());
            formData.append('Email', email.trim());
            formData.append('Telefone', telefone.trim());

            if (arquivoFoto) {
                formData.append('Imagem', arquivoFoto);
            }

            await api.put(`/Usuario/${usuario.id}`, formData);

            const salvo = await buscarUsuario();
            setUsuario(salvo);
            preencherCampos(salvo);

            alert('Perfil atualizado com sucesso!');
        } catch (error) {
            console.error('Erro ao salvar perfil:', error);
        } finally {
            setSalvando(false);
        }
    }

    function alterarFoto(event) {
        const arquivo = event.target.files[0];

        if (arquivo) {
            setFotoPerfil(URL.createObjectURL(arquivo));
            setArquivoFoto(arquivo);
        }
    }

    return (
        <div style={{ display: 'flex' }}>

            <Aside />

            <div style={editarPerfilStyles.container}>

                <div style={editarPerfilStyles.banner}>
                    <img
                        src={logo}
                        width={300}
                        height={400}
                        alt="Logo Nyvie"
                        style={editarPerfilStyles.logo}
                    />
                </div>

                <div style={editarPerfilStyles.conteudo}>

                    <div style={editarPerfilStyles.perfil}>
                        <img
                            src={fotoPerfil}
                            alt="Foto do perfil"
                            style={editarPerfilStyles.profile}
                        />

                        <h3 style={editarPerfilStyles.nome}>
                            {usuario?.nome}
                        </h3>

                        <p style={editarPerfilStyles.email}>
                            {usuario?.email}
                        </p>

                        <div style={editarPerfilStyles.campoContainer}>
                            <label htmlFor="telefone">
                                Telefone:
                            </label>
                            <input
                                id="telefone"
                                value={telefone}
                                onChange={(e) => setTelefone(e.target.value)}
                                type="tel"
                                placeholder="Digite o seu número"
                                style={editarPerfilStyles.input}
                                autoComplete="tel"
                            />
                        </div>

                        <div style={editarPerfilStyles.campoContainer}>
                            <label htmlFor="email">
                                E-mail:
                            </label>
                            <input
                                id="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                type="email"
                                placeholder="Digite o seu e-mail"
                                style={editarPerfilStyles.input}
                                autoComplete="email"
                            />
                        </div>

                        <div style={editarPerfilStyles.campoContainer}>
                            <label htmlFor="departamento">
                                Departamento:
                            </label>
                            <input
                                id="departamento"
                                value={departamento}
                                readOnly
                                type="text"
                                placeholder="Digite o seu departamento"
                                style={editarPerfilStyles.input}
                            />
                        </div>
                    </div>

                    <div style={editarPerfilStyles.board}>

                        <h2 style={editarPerfilStyles.titulo}>
                            Editar Perfil
                        </h2>

                        <p style={editarPerfilStyles.subtitulo}>
                            Atualize suas informações para deixar seu perfil
                            ainda mais completo.
                        </p>

                        <div style={editarPerfilStyles.info}>

                            <div style={editarPerfilStyles.fotoContainer}>
                                <h3 style={editarPerfilStyles.subtitulofoto}>
                                    Foto Perfil
                                </h3>

                                <img
                                    src={fotoPerfil}
                                    alt="Foto do perfil"
                                    style={editarPerfilStyles.profileInfo}
                                />

                                <label style={editarPerfilStyles.botaoAlterarFoto}>
                                    Alterar foto
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={alterarFoto}
                                        style={editarPerfilStyles.inputFoto}
                                    />
                                </label>
                            </div>

                            <div>
                                <h3 style={editarPerfilStyles.subtituloinfo}>
                                    Informações pessoais
                                </h3>

                                <div style={editarPerfilStyles.formulario}>

                                    <div style={editarPerfilStyles.campoContainer}>
                                        <label htmlFor="nome">
                                            Nome:
                                        </label>
                                        <input
                                            id="nome"
                                            value={nome}
                                            onChange={(e) => setNome(e.target.value)}
                                            type="text"
                                            placeholder="Digite seu nome"
                                            style={editarPerfilStyles.input}
                                            autoComplete="name"
                                        />
                                    </div>

                                    <div style={editarPerfilStyles.campoContainer}>
                                        <label htmlFor="emailPerfil">
                                            E-mail:
                                        </label>
                                        <input
                                            id="emailPerfil"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            type="email"
                                            placeholder="Digite seu e-mail"
                                            style={editarPerfilStyles.input}
                                            autoComplete="email"
                                        />
                                    </div>

                                    <div style={editarPerfilStyles.campoContainer}>
                                        <label htmlFor="telefonePerfil">
                                            Telefone:
                                        </label>
                                        <input
                                            id="telefonePerfil"
                                            value={telefone}
                                            onChange={(e) => setTelefone(e.target.value)}
                                            type="tel"
                                            placeholder="Digite seu número"
                                            style={editarPerfilStyles.input}
                                            autoComplete="tel"
                                        />
                                    </div>

                                    <div style={editarPerfilStyles.campoContainer}>
                                        <label htmlFor="departamentoPerfil">
                                            Departamento:
                                        </label>
                                        <input
                                            id="departamentoPerfil"
                                            value={departamento}
                                            readOnly
                                            type="text"
                                            placeholder="Digite seu departamento"
                                            style={editarPerfilStyles.input}
                                        />
                                    </div>

                                </div>
                            </div>

                        </div>

                        <div style={editarPerfilStyles.botoes}>
                            <button
                                type="button"
                                style={editarPerfilStyles.botaoCancelar}
                                onClick={cancelar}
                            >
                                Cancelar
                            </button>

                            <button
                                type="button"
                                style={editarPerfilStyles.botaoSalvar}
                                onClick={salvar}
                                disabled={salvando}
                            >
                                Salvar
                            </button>
                        </div>

                    </div>

                </div>
            </div>
        </div>
    );
}
