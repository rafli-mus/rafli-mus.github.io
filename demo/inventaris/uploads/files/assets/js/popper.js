<!DOCTYPE html>
<html lang="id">
	<head>
		<meta http-equiv="X-UA-Compatible" content="IE=edge" />
		<meta http-equiv="content-type" content="text/html;charset=utf-8" />
		<title></title>
		<link rel="preconnect" href="https://fonts.googleapis.com" /><link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
		<meta name="theme-color" content="#14532d" />
<meta name="application-name" content="Inventaris SMAN" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="Inventaris SMAN" />
<link rel="manifest" href="http://127.0.0.1:8079/uploads/files/assets/js/manifest.webmanifest" />
<link rel="icon" type="image/png" sizes="192x192" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/images/icon-192.png" />
<link rel="shortcut icon" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/images/favicon.png" />
<link rel="apple-touch-icon" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/images/apple-touch-icon.png" />
				<meta name="viewport" content="width=device-width, initial-scale=1.0" />
			<link rel="stylesheet" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/css/font-awesome.min.css?v=1796249692" />
			<link rel="stylesheet" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/css/animate.css?v=1796249692" />
			<link rel="stylesheet" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/css/bootstrap-theme-default.css?v=1796249692" />
			<link rel="stylesheet" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/css/custom-style.css?v=1796249692" />
			<link rel="stylesheet" href="http://127.0.0.1:8079/uploads/files/assets/js/assets/css/modern-theme.css?v=1796249692" />
			<script type="text/javascript" src="http://127.0.0.1:8079/uploads/files/assets/js/assets/js/jquery-3.3.1.min.js?v=1796249692"></script>
			</head>
	<body id="index" class="auth-body">
		<div id="page-wrapper">
			<div id="topbar" class="navbar navbar-expand-md fixed-top navbar-dark bg-dark">
				<div class="container-fluid">
					<a class="navbar-brand" href="http://127.0.0.1:8079/uploads/files/assets/js/Home">
						<img class="img-responsive brand-logo" src="http://127.0.0.1:8079/uploads/files/assets/js/assets/images/logo.png" alt="Logo SMAN Ambulu" />
						<span class="brand-text"><strong>Inventaris Aset</strong><small>SMAN Ambulu</small></span>
					</a>
				</div>
			</div>
			<div id="main-content">
				<div id="page-content">
					<style>
	.info-404 h1 {
		font-size: 172px;
		font-weight: bold;
		color: red;
	}
</style>
<div class="container">
	<div class="info-404 text-center">
		<h1 class="my-3">404</h1>
		<h2 class="text-muted">Page Not Found</h2>
					<div class="text-muted my-3"><small><b>Popper.jsController</b> Was  Not Found In Controller Directory. <b>Please Check </b>app/controllers/</small></div>
				<div class="text-center">
			<a href="http://127.0.0.1:8079/uploads/files/assets/js/Home" class="btn btn-primary">Go to home page</a>
		</div>
	</div>
</div>				</div>
				<footer class="footer app-footer">
	<div class="container-fluid">
		<div class="app-footer-inner">
			<div class="copyright">Hak Cipta &copy; PLP SMAN AMBULU 2026</div>
			<div class="app-footer-meta">Inventaris Aset SMAN Ambulu</div>
		</div>
	</div>
</footer>
			</div>
		</div>
				<script type="text/javascript" src="http://127.0.0.1:8079/uploads/files/assets/js/assets/js/popper.js?v=1796249692"></script>
				<script type="text/javascript" src="http://127.0.0.1:8079/uploads/files/assets/js/assets/js/bootstrap-4.3.1.min.js?v=1796249692"></script>
				<script>
(function(){
	if(!('serviceWorker' in navigator)){ return; }
	// service worker hanya jalan di https:// atau localhost
	window.addEventListener('load', function(){
		navigator.serviceWorker.register('http://127.0.0.1:8079/uploads/files/assets/js/sw.js', { scope: 'http://127.0.0.1:8079/uploads/files/assets/js/' }).catch(function(){});
	});
	var deferred = null;
	var btn = document.getElementById('pwa-install-btn');
	window.addEventListener('beforeinstallprompt', function(e){
		e.preventDefault();
		deferred = e;
		if(btn){ btn.hidden = false; }
	});
	if(btn){
		btn.addEventListener('click', function(){
			if(!deferred){ return; }
			deferred.prompt();
			deferred.userChoice.finally(function(){ deferred = null; btn.hidden = true; });
		});
	}
	window.addEventListener('appinstalled', function(){ if(btn){ btn.hidden = true; } });
})();
</script>
	</body>
</html>
