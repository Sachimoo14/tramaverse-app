FROM frappe/bench:latest

USER root

COPY --chown=frappe:frappe . /workspace/lms
RUN chmod +x /workspace/lms/docker/railway-start.sh

WORKDIR /home/frappe

EXPOSE 8000

CMD ["bash", "/workspace/lms/docker/railway-start.sh"]
